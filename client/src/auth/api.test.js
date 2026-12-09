// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { requestJson } from './api'
afterEach(() => vi.unstubAllGlobals())
const capacityMessage='Academic demo capacity is busy. Retry shortly.'
const failure=(message,status=503)=>({ok:false,status,json:async()=>({message})})
test('capacity retries are limited to two retries of a read request',async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(failure(capacityMessage))
    .mockResolvedValueOnce(failure(capacityMessage)).mockResolvedValueOnce({ok:true,json:async()=>({total:2})})
  vi.stubGlobal('fetch',fetch)
  await expect(requestJson('/reports/low-stock')).resolves.toEqual({total:2})
  expect(fetch).toHaveBeenCalledTimes(3)
  fetch.mockClear().mockResolvedValue(failure(capacityMessage))
  await expect(requestJson('/reports/low-stock')).rejects.toMatchObject({status:503})
  expect(fetch).toHaveBeenCalledTimes(3)
})
test.each([
  ['GET','Academic demo authorization unavailable.',503],
  ['GET','Academic demo capacity is busy. Retry shortly.',403],
  ['POST',capacityMessage,503],
  ['DELETE',capacityMessage,503],
])('does not retry %s with %s (%s)',async(method,message,status)=>{
  const fetch=vi.fn().mockResolvedValue(failure(message,status))
  vi.stubGlobal('fetch',fetch)
  await expect(requestJson('/reports/low-stock',{method})).rejects.toMatchObject({status})
  expect(fetch).toHaveBeenCalledTimes(1)
})
test('aborted navigation stops a pending capacity retry',async()=>{
  const controller=new AbortController()
  const fetch=vi.fn(async()=>{controller.abort();return failure(capacityMessage)})
  vi.stubGlobal('fetch',fetch)
  await expect(requestJson('/reports/low-stock',{signal:controller.signal})).rejects.toMatchObject({name:'AbortError'})
  expect(fetch).toHaveBeenCalledTimes(1)
})
test('expired protected account requests trigger session refresh without looping on auth/me',async()=>{
  const expired=vi.fn()
  window.addEventListener('tgp:unauthorized',expired)
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:false,status:401,json:async()=>({message:'Please sign in again.'})})))
  try {
    await expect(requestJson('/auth/users')).rejects.toMatchObject({status:401})
    expect(expired).toHaveBeenCalledTimes(1)
    await expect(requestJson('/auth/me')).rejects.toMatchObject({status:401})
    expect(expired).toHaveBeenCalledTimes(1)
  } finally {window.removeEventListener('tgp:unauthorized',expired)}
})
test('multipart requests preserve browser boundaries and existing CSRF/cookie controls', async () => {
  const fetch = vi.fn(async () => ({ ok: true, json: async () => ({ success: true }) }))
  vi.stubGlobal('fetch', fetch)
  const body = new FormData(); body.append('expected_image', '')
  await requestJson('/products/1/image', { method: 'PUT', body })
  expect(fetch.mock.calls[0][1].headers['Content-Type']).toBeUndefined()
  expect(fetch.mock.calls[0][1].headers['X-TGP-Request']).toBe('1')
  expect(fetch.mock.calls[0][1].credentials).toBe('same-origin')
  await requestJson('/products', { method: 'POST', body: '{}' })
  expect(fetch.mock.calls[1][1].headers['Content-Type']).toBe('application/json')
})
test('checkout correction acknowledgement is carried only for explicit server-closed references',async()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:false,status:422,json:async()=>({message:'Correct cash',checkout_state:'closed'})})))
  await expect(requestJson('/pos/checkout',{method:'POST',body:'{}'})).rejects.toMatchObject({status:422,checkoutState:'closed'})
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:false,status:409,json:async()=>({message:'Conflict'})})))
  try{await requestJson('/pos/checkout',{method:'POST',body:'{}'})}catch(error){expect(error.checkoutState).toBeUndefined()}
})
