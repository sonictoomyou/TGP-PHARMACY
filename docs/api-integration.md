# API Integration Documentation

**Project:** TGP Pharmacy Inventory and Sales Management System  
**Subject:** System Analysis and Design  
**Phase:** Phase 4 - Implementation and Integration  
**Document date:** November 24, 2026

## 1. Purpose and scope

This document describes how the React frontend integrates with the Express REST API and PostgreSQL database. It covers connection settings, authentication, endpoint groups, request examples, error handling, and integration verification.

The endpoint inventory is based on the current source code. Examples use illustrative account names and record IDs; replace them with authorized test data. This document does not certify that a deployed environment has enabled every feature.

## 2. System architecture

```text
Browser / React frontend
          |
          | HTTP(S) requests to /api
          v
Node.js / Express REST API
          |
          | Validated requests, role checks, parameterized SQL
          v
PostgreSQL database
```

| Component | Implementation |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js 24 or later, Express, JavaScript ES modules |
| Database | PostgreSQL through the `pg` connection pool; Neon configuration supported |
| Request validation | Zod |
| Authentication | JWT in an HttpOnly session cookie with a server-side session registry |
| Password hashing | Argon2id |
| Report files | Excel through ExcelJS; PDF through PDFKit |
| Optional product images | Cloudinary, with server-side image processing |

The browser communicates with the backend rather than connecting directly to PostgreSQL. The backend validates inputs, authorizes actions, applies business rules, and records supported audit events.

## 3. Connection and configuration

### 3.1 API addresses

| Environment | API base address | Frontend behavior |
| --- | --- | --- |
| Local backend | `http://localhost:5000/api` | API runs on port 5000 by default |
| Local frontend | `/api` from `http://localhost:5173` | Vite proxies `/api` to `http://localhost:5000` |
| Hosted application | `https://<application-host>/api` | Frontend and API should use the same public origin |

All endpoint paths below include `/api`. The hosted address is a placeholder, not a verified deployment URL.

### 3.2 Standard backend configuration

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port; defaults to `5000` |
| `CLIENT_ORIGIN` | Exact allowed frontend origin; defaults to `http://localhost:5173`; no trailing slash |
| `DATABASE_URL` | PostgreSQL connection string, supplied privately |
| `JWT_SECRET` | Session signing secret, supplied privately |
| `JWT_TTL_SECONDS` | Session lifetime; defaults to 900 seconds, allowed range 60-3600 |
| `NODE_ENV` | Runtime environment; production enables secure cookie behavior |
| `CONTROLLED_WORKFLOWS_ENABLED` | Enables controlled workflows when set to `true`, subject to schema readiness |
| `RETURN_RESTOCK_ENABLED` | Enables supported return-restocking workflow when set to `true`, subject to other controls |

The standard runtime reads `server/.env`; existing process environment variables take precedence. The academic cloud runtime uses its own validated configuration and authorization process. See [Academic Cloud Demo](docs/ACADEMIC_CLOUD_DEMO.md) for that deployment path.

Database credentials, signing secrets, session cookies, and private deployment files must not be included in this submission or frontend code.

### 3.3 Local startup

With dependencies installed, the database schema prepared, private environment variables configured, and an authorized account available, run the following in separate terminals:

Backend, from `server`:

```powershell
npm.cmd run dev
```

Frontend, from `client`:

```powershell
npm.cmd run dev
```

The first administrator is provisioned through the existing bootstrap process, not public registration. See [Authentication Setup](server/AUTHENTICATION.md) and [Database Setup](server/database/README.md).

## 4. Request and response conventions

### 4.1 Headers and cookies

For JSON requests with a body:

```http
Content-Type: application/json
X-TGP-Request: 1
```

Mutating requests such as `POST`, `PATCH`, `PUT`, and `DELETE` must also carry an `Origin` matching `CLIENT_ORIGIN`. Browsers generate this header automatically; Postman must send it explicitly. For local development:

```http
Origin: http://localhost:5173
```

Protected routes require the login cookie. The current frontend uses `credentials: 'same-origin'` and relative `/api` paths. Product-image uploads use `multipart/form-data`; allow the browser to generate its content type and boundary.

### 4.2 Response structures

Single-record endpoints commonly return:

```json
{
  "success": true,
  "data": {}
}
```

Paginated endpoints commonly include `data`, `total`, `page`, and `limit`. Authentication endpoints use `user` rather than `data` for account responses. Reports may return report-specific fields; do not assume every endpoint has an identical response shape.

Errors generally return:

```json
{
  "success": false,
  "message": "Please sign in again."
}
```

Some workflow and exchange errors also include `code`. Checkout errors can include `checkout_state: "closed"`.

### 4.3 Input conventions

- Record IDs are generally positive PostgreSQL integers. Exchange IDs and checkout request IDs use UUIDs.
- Use `YYYY-MM-DD` for date inputs.
- Supply monetary values as decimal strings to preserve precision. Checkout `amount_paid` specifically requires a string with at most two decimal places.
- Paginated product, account, purchasing, and workflow lists generally default to `page=1&limit=20`, with a maximum limit of 100.
- Request validators reject unsupported fields. Query filters differ by endpoint; do not reuse all filters across modules.

## 5. Authentication and roles

### 5.1 Session flow

1. Submit assigned credentials to `POST /api/auth/login`.
2. On success, the API sets an HttpOnly session cookie and returns public account information and `expiresAt`.
3. The browser includes the cookie in subsequent same-origin API requests.
4. The API verifies the token, server session registry, current account status, and role.
5. `POST /api/auth/logout` revokes the current session and clears the cookie.

The local cookie name is `tgp_session`. Secure configurations use `__Secure-tgp_session`. Cookies use `SameSite=Strict` and path `/api`; secure configurations also use `Secure`. The token is not returned in JSON or stored in browser localStorage.

Sessions and the login limiter are process-local. Operate a single API process with the current implementation; a restart revokes sessions. Login is limited to 10 attempts per IP per 15 minutes.

### 5.2 Role overview

| Role | Main API access |
| --- | --- |
| Employee | Inventory viewing, POS, and permitted workflow/exchange actions |
| Manager | Employee functions plus inventory maintenance, purchasing, authorized reviews, and selected reports |
| Administrator | Management functions plus account administration, audit logs, additional reports, exports, and permitted settings |

Endpoint and service-level restrictions still apply. For example, changing `reorder_level` requires an administrator, and approval workflows can require an independent reviewer.

## 6. Endpoint reference

Access labels: **Public** = no session required; **All roles** = active employee, manager, or administrator; **Management** = manager or administrator; **Admin** = administrator only.

### 6.1 Health

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | API liveness |
| GET | `/api/health/db` | Public | Database connectivity check |

The standard liveness response is:

```json
{"success":true,"status":"ok","message":"TGP Pharmacy API is running"}
```

Academic mode uses a different health payload with an academic-demo notice. Liveness alone does not prove database connectivity; use the database health endpoint separately.

### 6.2 Authentication and accounts

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Public; trusted request required | Sign in |
| GET | `/api/auth/me` | All roles | Current user and session expiry |
| POST | `/api/auth/logout` | Trusted request required | Revoke current session |
| GET | `/api/auth/dashboard/employee` | All roles | Employee dashboard authorization |
| GET | `/api/auth/dashboard/manager` | Management | Manager dashboard authorization |
| GET | `/api/auth/dashboard/admin` | Admin | Admin dashboard authorization |
| GET | `/api/auth/users` | Admin | Search and list accounts |
| GET | `/api/auth/users/:id` | Admin | Account details |
| POST | `/api/auth/users` | Admin | Create employee or manager |
| PATCH | `/api/auth/users/:id` | Admin | Edit supported account fields, subject to service restrictions |
| POST | `/api/auth/users/:id/deactivate` | Admin | Deactivate eligible staff account |

Login body: `username`, `password`. User creation body: `username`, `password`, `role`, optional `full_name`. Creation allows `employee` or `manager`; new passwords must be 12-128 characters. Supported edit fields are `username`, `password`, `role`, `full_name`, and `status`, subject to account restrictions. Account edits revoke the target's sessions. Logout and deactivation accept `{}`.

Account listing supports `q`, `page`, and `limit`. There is no public registration endpoint.

### 6.3 Products and inventory

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/products` | All roles | Search products |
| GET | `/api/products/:id` | All roles | Product details |
| POST | `/api/products` | Management | Create product |
| PATCH | `/api/products/:id` | Management | Edit product |
| POST | `/api/products/:id/batches` | Management | Create zero-stock batch |
| GET | `/api/inventory/batches` | All roles | List batches |
| PATCH | `/api/inventory/batches/:id` | Management | Edit batch metadata and prices |
| GET | `/api/inventory/low-stock` | All roles | Low-stock products |
| GET | `/api/inventory/near-expiry` | All roles | Near-expiry batches |
| GET | `/api/products/:id/image` | All roles | Image availability and reference |
| PUT | `/api/products/:id/image` | Management | Upload or replace image when enabled |
| DELETE | `/api/products/:id/image` | Management | Remove image when enabled |

Product queries support `q`, `category`, `stock=all|low`, `page`, and `limit`. Batch queries support `q`, `product_id`, `status`, `page`, and `limit`; status values are `all`, `near_expiry`, `expiring_today`, and `expired`.

Product creation requires `name` and `unit_price`; optional fields include `generic_name`, `category`, and `reorder_level`. The optional `strength_dosage` field requires enabled operational support and schema readiness. Supplying `reorder_level` requires Admin access.

Batch creation requires `batch_no`, `expiry_date`, `cost_price`, and `selling_price`. A new batch has zero stock; `qty_on_hand` may only be supplied as `0` during creation and is not accepted for editing. Stock increases use approved receiving or authorized workflows.

Image upload requires one JPEG/PNG file up to 5 MiB in the multipart `image` field, plus `expected_image`. Use the current public image ID or an empty string for no current image. Deletion sends JSON containing `expected_image`. Concurrent image changes can produce `409`; reload before retrying. Image operations require an enabled provider and supporting schema and can be disabled in academic mode.

### 6.4 Suppliers, purchasing, and stock receiving

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET / POST | `/api/suppliers` | Management | List or create suppliers |
| GET / PATCH | `/api/suppliers/:id` | Management | Read or edit supplier |
| GET / POST | `/api/purchase-orders` | Management | List or create purchase orders |
| GET | `/api/purchase-orders/:id` | Management | Purchase order details |
| POST | `/api/purchase-orders/:id/approve` | Management | Approve eligible order |
| GET / POST | `/api/stock-ins` | Management | List or create stock-in documents |
| GET | `/api/stock-ins/:id` | Management | Stock-in details |
| POST | `/api/stock-ins/:id/approve` | Management | Approve eligible receiving document |

Purchasing lists accept `q`, `status=all|pending|approved`, `page`, and `limit`. Approval requests send `{}`. Business eligibility and reviewer restrictions are checked by the backend.

Supplier creation requires `name`; `contact_no` and `address` are optional. Extended fields `contact_person`, `email`, and `status` require enabled operational support and schema readiness.

Purchase orders require `supplier_id` and 1-100 `items`, each with `product_id`, positive `quantity`, and `unit_cost`. Stock-in creation requires `supplier_id`, `delivery_ref`, and items containing `product_id`, `quantity`, `batch_no`, `expiry_date`, `cost_price`, and `selling_price`.

### 6.5 Point of sale

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/pos/products` | All roles | Search POS products |
| POST | `/api/pos/quote` | All roles | Validate cart and obtain signed quote |
| POST | `/api/pos/checkout` | All roles | Complete reviewed cash sale |
| GET | `/api/pos/sales/:id` | All roles; receipt visibility rules apply | Retrieve receipt |
| GET | `/api/pos/checkouts/:requestId` | All roles; actor restrictions apply | Check checkout outcome |
| POST | `/api/pos/checkouts/:requestId/resolve` | All roles; actor restrictions apply | Resolve uncertain checkout; body `{}` |
| GET | `/api/pos/benefits/availability` | All roles | Check benefit checkout availability |
| POST | `/api/pos/benefits/verify` | All roles; feature dependent | Verify supported benefit documents |
| POST | `/api/pos/benefits/quote` | All roles; feature dependent | Obtain supported benefit quote |

Standard quote input contains `items`, each with a unique `product_id` and positive integer `quantity`. A cart supports 1-100 product lines.

For a new checkout, submit the reviewed items, `amount_paid`, a fresh UUID `request_id`, and the returned `quote_token`. Totals and stock eligibility come from the server. Inventory allocation follows FEFO rules. A new successful checkout returns `201`; replay of a completed request returns `200`.

If a response is lost, preserve the request ID and check or resolve its outcome before starting a replacement sale. Do not automatically create another checkout UUID. If the backend explicitly reports `checkout_state: "closed"`, obtain a fresh quote and start a new reviewed attempt.

Benefit routes and benefit-bearing checkout require an enabled service. The standard runtime reports them unavailable; the authorized academic runtime can provide synthetic demonstrations. Clients must check availability before presenting the workflow as usable.

### 6.6 Controlled workflows

Prefix: `/api/workflows`. Availability depends on feature configuration and supporting schema.

| Method | Endpoint suffix | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/capabilities` | All roles | Check workflow and restocking availability |
| GET | `/receipt?receipt=<reference>` | All roles | Look up eligible receipt |
| GET | `/pharmacist-authorizations` | Management | Available authorizations |
| GET / POST | `/adjustments` | All roles; service rules apply | List or request adjustment |
| GET | `/adjustments/:id` | All roles; visibility rules apply | Adjustment details |
| POST | `/adjustments/:id/decision` | Management | Approve or reject |
| GET / POST | `/returns` | All roles; service rules apply | List or request return |
| GET | `/returns/:id` | All roles; visibility rules apply | Return details |
| POST | `/returns/:id/decision` | Management | Approve or reject |
| POST | `/returns/:id/receive` | All roles; service rules apply | Receive approved return; body `{}` |
| GET / POST | `/dispositions` | Management | List or request returned-stock disposition |
| GET | `/dispositions/:id` | Management | Disposition details |
| POST | `/dispositions/:id/decision` | Management | Review disposition |

Adjustment requests require `batch_id`, nonzero signed `quantity`, `reason`, and UUID `request_key`. Return requests require `sale_id`, `sale_item_id`, positive `quantity`, `reason`, and `request_key`. Disposition requests require `return_id`, `quantity`, `action`, `reason`, and `request_key`; actions are `destroy`, `supplier_return`, or `restock`.

Decisions use `decision: "approved"` or `"rejected"`; rejection requires `reason`. Restock approval additionally requires enabled restocking, valid `authorization_id`, an `assessment`, and `restock_eligible: true`. Returned medicines are not automatically restored to sellable inventory.

### 6.7 Product exchanges

Prefix: `/api/exchanges`. Check `/availability` first; remaining routes return `503` when the service is unavailable. Service-level ownership, independent-review, and state checks apply.

| Method | Endpoint suffix | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/availability` | All roles | Supported exchange modes |
| GET | `/sources?receipt=<reference>` | All roles | Eligible source sale lines |
| GET | `/products?q=<search>` | All roles | Replacement products |
| GET / POST | `/` | All roles | List or create exchange requests |
| POST | `/quote` | All roles | Initial exchange quote |
| POST | `/resolve-request` | All roles | Resolve request creation using `request_id` |
| GET | `/:id` | All roles | Exchange details; ID is a UUID |
| POST | `/:id/decision` | Management | Review exchange |
| POST | `/:id/cancel` | All roles | Cancel eligible exchange |
| POST | `/:id/quote` | All roles | Quote approved exchange; body `{}` |
| POST | `/:id/post` | All roles | Post eligible reviewed exchange |
| POST | `/:id/resolve` | All roles | Resolve posting using `request_id` |
| GET | `/report?from=<date>&to=<date>` | Admin | Exchange report; optional `format=xlsx|pdf` |

Listing accepts `state=all|pending|approved|rejected|cancelled|posted`. Request and posting payloads are validated by the exchange service; see `server/src/services/exchange-validation.js` for detailed schemas. Availability and policy determine supported cases, including eligible equal-value or higher-value exchanges. Unsupported settlement cases return `422`.

### 6.8 Reports and audit logs

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/reports/sales` | Management | Sales by `day`, `week`, or `month`; monthly requires Admin |
| GET | `/api/reports/low-stock` | Management | Low-stock report |
| GET | `/api/reports/near-expiry` | Management | Near-expiry report |
| GET | `/api/reports/products` | Admin | Product sales report |
| GET | `/api/reports/profit` | Admin | Profit report |
| GET | `/api/reports/valuation` | Admin | Inventory valuation |
| GET | `/api/reports/transactions` | Admin | Transaction history |
| GET | `/api/reports/categories` | Admin | Category report |
| GET | `/api/reports/best-selling` | Admin | Best-selling products |
| GET | `/api/reports/slow-moving` | Admin | Slow-moving products |
| GET | `/api/reports/returns` | Admin | Returns report |
| GET | `/api/reports/:kind/export?format=xlsx|pdf` | Admin | Export supported report |
| GET | `/api/audit-logs` | Admin | Filtered, paginated activity logs |

Date-based reports require `from` and `to`, with an inclusive range of at most 366 days. Sales supports `period=day|week|month`. Valuation accepts no filters. Low-stock and near-expiry use inventory filters. Receipt filtering is restricted to transaction history; category filtering is supported only on specified report kinds.

Exports return binary files, not JSON. Supported export kinds are `sales`, `products`, `profit`, `valuation`, `low-stock`, `near-expiry`, `transactions`, `categories`, `best-selling`, `slow-moving`, and `returns`. Exchange export uses `/api/exchanges/report`. Do not pass pagination, `stock`, or `status` overrides to report exports. Some exports enforce a 10,000-row limit and return `422` when filters must be narrowed.

### 6.9 Extended operations

Prefix: `/api/operations`. The standard runtime can report these features unavailable. Use `/availability` to discover support.

| Method | Endpoint suffix | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/availability` | All roles | Preferences, purchasing, and metadata availability |
| GET / PUT | `/notification-preferences` | Admin | Read or save supported notification preferences |
| GET / PATCH | `/purchase-orders/:id` | Management | Read or edit extended purchase-order metadata |
| POST | `/stock-ins` | Management | Supported linked receiving workflow |
| POST | `/receiving-attempts/:key/resolve` | Management | Resolve receiving outcome; UUID key and body `{}` |

Extended operations reject query parameters after the availability route. Use their dedicated service schemas instead of assuming legacy stock-in payloads apply.

## 7. Integration examples

### 7.1 Login through the frontend

```javascript
const response = await fetch('/api/auth/login', {
  method: 'POST',
  credentials: 'same-origin',
  headers: {
    'Content-Type': 'application/json',
    'X-TGP-Request': '1',
  },
  body: JSON.stringify({ username, password }),
});
const result = await response.json();
if (!response.ok) throw new Error(result.message || 'Sign-in failed.');
// result.user contains public account fields. The browser retains the cookie.
```

Use the existing `client/src/auth/api.js` helper in the application. It centralizes JSON requests, headers, and unauthorized-session events.

### 7.2 Search products

```http
GET /api/products?q=paracetamol&page=1&limit=20
Cookie: <session cookie managed by browser or Postman>
```

### 7.3 Create a product

Management request body for `POST /api/products`:

```json
{
  "name": "Paracetamol 500 mg Tablet",
  "generic_name": "Paracetamol",
  "category": "Analgesic",
  "unit_price": "5.00"
}
```

Expected successful creation: HTTP `201` with `{ "success": true, "data": ... }`. The backend assigns the product ID.

### 7.4 Create a purchase order

Request body for `POST /api/purchase-orders`:

```json
{
  "supplier_id": 101,
  "items": [
    { "product_id": 201, "quantity": 100, "unit_cost": "3.00" }
  ]
}
```

IDs `101` and `201` are illustrative. Use real test-record IDs and review the returned document before approval.

### 7.5 Quote and checkout

First request: `POST /api/pos/quote`:

```json
{
  "items": [{ "product_id": 201, "quantity": 2 }]
}
```

Then submit the reviewed cart to `POST /api/pos/checkout`:

```json
{
  "items": [{ "product_id": 201, "quantity": 2 }],
  "request_id": "7d319a96-1852-48cd-96ef-3ee321aa49de",
  "amount_paid": "20.00",
  "quote_token": "<token returned by the quote endpoint>"
}
```

Generate a new UUID for each genuinely new checkout attempt; preserve that UUID during outcome recovery. The token placeholder must be replaced with the actual quote token. Cash must cover the server-calculated total.

### 7.6 Sales report and export

```http
GET /api/reports/sales?from=2026-11-01&to=2026-11-24&period=day
GET /api/reports/sales/export?from=2026-11-01&to=2026-11-24&period=day&format=pdf
```

The first response is JSON. The second requires Admin access and returns a PDF attachment. The frontend's `downloadReport` helper handles binary downloads.

## 8. Error handling

| HTTP status | Meaning | Client action |
| --- | --- | --- |
| 200 | Successful read/action or completed checkout replay | Process response |
| 201 | Created record or new checkout | Use returned record/reference |
| 400 | Invalid body, ID, or query | Correct fields using the endpoint schema |
| 401 | Missing, invalid, revoked, or expired session | Sign in again |
| 403 | Insufficient role or rejected origin/header | Check role and trusted-request configuration |
| 404 | Route or eligible record not found | Check path, ID, and permitted visibility |
| 409 | Conflict, stale quote/reference, duplicate, or state change | Refresh or resolve the saved attempt before retrying |
| 422 | Business case cannot be processed or report exceeds limit | Correct cash, review supported workflow, or narrow filters |
| 429 | Rate limit exceeded | Wait before retrying |
| 500 | Unexpected server failure | Show generic error; investigate server-side |
| 502 | Image-provider failure | Reload image state before retrying |
| 503 | Service, feature, schema, database, or demo capacity unavailable | Check readiness and availability; resolve uncertain mutations |

Academic cloud ingress may also reject a mismatched host with `421` or a mismatched origin with `403`. Its HTTPS and capacity controls can return `503`.

Avoid automatic retries of writes when a network failure leaves the result uncertain. Use checkout, exchange, or receiving recovery endpoints where provided; otherwise reload the affected records before deciding whether another write is needed.

## 9. Integration verification checklist

The checks below are a recommended verification procedure, not a claim that they were executed for this documentation task. Use isolated synthetic data for mutations.

| Check | Expected result |
| --- | --- |
| Call `/api/health` | Liveness JSON and HTTP 200 |
| Call `/api/health/db` | HTTP 200 when database query succeeds; 503 otherwise |
| Login with valid assigned credentials | Public user response and session cookie |
| Call `/api/auth/me` after login | Current active user and expiry |
| Call protected endpoint without cookie | HTTP 401 |
| Submit mutation with missing trusted headers | HTTP 403 |
| Attempt Admin endpoint as Employee | HTTP 403 |
| Search products using frontend | Request passes through Vite proxy and returns permitted records |
| Submit invalid product fields | HTTP 400 without creating product |
| Create stock batch | Initial quantity remains zero |
| Create and approve eligible receiving | Stock updates only through authorized business flow |
| Quote and checkout an available cart | Server-calculated receipt and stock movement |
| Reuse completed checkout request ID | Existing outcome returned without duplicate sale |
| Check optional-feature availability | UI reflects actual enabled capabilities |
| Export report as Admin | Correct binary attachment type |
| Logout, then call protected endpoint | HTTP 401 |

Postman setup: use the local or authorized hosted API base URL, enable its cookie jar, send JSON content type where applicable, and include the exact configured `Origin` plus `X-TGP-Request: 1` for writes. Login first and reuse the same API host for protected requests.

Existing automated checks can be run from the relevant folders:

```powershell
# From server
npm.cmd test
npm.cmd run db:check

# From client
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

Database integration suites have separate opt-in requirements. Consult module documentation before running them against any database.

## 10. Implementation references

| Source | Relevance |
| --- | --- |
| [Application composition](server/src/app.js) | API prefixes, middleware, runtime-dependent services |
| [API routes](server/src/routes/) | Methods, paths, response wrappers, route permissions |
| [Service validation](server/src/services/) | Request/query schemas and business services |
| [Authentication middleware](server/src/middleware/auth.js) | Session checks, roles, trusted-request requirements |
| [Frontend API helper](client/src/auth/api.js) | Fetch configuration and file download handling |
| [Vite configuration](client/vite.config.js) | Local `/api` proxy |
| [Authentication documentation](server/AUTHENTICATION.md) | Session configuration and bootstrap instructions |
| [Deployment documentation](docs/DEPLOYMENT.md) | Deployment setup |
| [Academic cloud documentation](docs/ACADEMIC_CLOUD_DEMO.md) | Authorized academic runtime setup |

This document was prepared by inspecting source files. Earlier module notes may describe older implementation stages; current route and validation files determine the actual API contract. No application code or private configuration was changed to prepare this document.
