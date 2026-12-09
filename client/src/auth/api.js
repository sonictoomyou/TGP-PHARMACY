export async function requestJson(path, options = {}) {
  const request = {
    credentials: 'same-origin', ...options,
    headers: { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), 'X-TGP-Request': '1', ...options.headers },
  }
  let response, body
  for (let attempt = 0; ; attempt++) {
    response = await fetch(`/api${path}`, request)
    body = await response.json().catch(() => ({}))
    if (attempt === 2 || (options.method ?? 'GET').toUpperCase() !== 'GET' ||
      response.status !== 503 || body.message !== 'Academic demo capacity is busy. Retry shortly.') break
    await new Promise(resolve => setTimeout(resolve, 250 * (attempt + 1) + Math.random() * 150))
    options.signal?.throwIfAborted()
  }
  if (!response.ok) {
    if (response.status === 401 && (!path.startsWith('/auth/') || path.startsWith('/auth/users'))) window.dispatchEvent(new Event('tgp:unauthorized'))
    const error = new Error(response.status >= 500
      ? 'The service is temporarily unavailable. Please try again.'
      : body.message || 'The request could not be completed.')
    error.status = response.status
    if (body.checkout_state === 'closed') error.checkoutState = 'closed'
    throw error
  }
  return body
}

export const api = (path, options) => requestJson(`/auth${path}`, options)

export async function downloadReport(path,filename){
  const response=await fetch(`/api${path}`,{credentials:'same-origin',headers:{'X-TGP-Request':'1'}})
  if(!response.ok){
    if(response.status===401)window.dispatchEvent(new Event('tgp:unauthorized'))
    const body=await response.json().catch(()=>({}))
    throw new Error(body.message||'Report export failed. Please try again.')
  }
  const url=URL.createObjectURL(await response.blob())
  const link=document.createElement('a');link.href=url;link.download=filename
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
