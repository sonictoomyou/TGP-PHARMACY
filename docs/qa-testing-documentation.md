# QA & TESTING DOCUMENTATION

## TGP Pharmacy Inventory and Sales Management System

**Branch:** Lawang Bato, Valenzuela City  
**Prepared for:** System Analysis and Design Project  
**Prepared by:** TGP Pharmacy Project Team  
**Document version:** 1.0  
**Preparation date:** November 24, 2026 (Asia/Manila)  
**Document type:** Consolidated QA evidence and testing reference

This document follows the overview, system testing, security review, and bug logging structure of the supplied Second Daze Apparel reference. Its application details, test evidence, and limitations belong to TGP Pharmacy. The reference project's names, test counts, production results, and defects have not been transferred to this project.

**Evidence boundary:** This is a documentation-only consolidation. No application tests, database operations, fixes, deployments, or acceptance sessions were performed while preparing it. Historical results below are attributed to the existing project reports. No current live-site pass or human sign-off is implied.

---

## Contents

1. Overview
2. System Testing
3. Bug Logging
4. Acceptance and Review Record
5. Evidence References

---

## 1. Overview

### 1.1 Purpose

This document records the available quality assurance evidence for the TGP Pharmacy Inventory and Sales Management System. It describes the scope, environments, previously reported results, functional scenarios, security controls, known findings, and outstanding acceptance work.

It gives the project team and evaluators a consistent basis for reviewing what has been tested, locating supporting records, and recording future actual results. Expected behavior, historical evidence, and tests still requiring execution are kept distinct.

### 1.2 System Under Test

The application is a centralized web-based inventory and sales workspace for one pharmacy branch. The interface uses React, Vite, and Tailwind CSS; the server uses Node.js and Express; persistent records use PostgreSQL.

The application supports product and batch records, expiry monitoring, cash-based POS, suppliers, purchasing and receiving, controlled returns and adjustments, supported exchanges, reports, administrative accounts, and audit records.

| Role | Main responsibilities |
|---|---|
| Owner / Admin | Administrative account management, thresholds, notification preferences, detailed reports, global audit review, and permitted management operations. |
| Manager | Product and batch maintenance, suppliers, purchasing, receiving, management reports, and permitted independent request review. |
| Employee | Product and batch lookup, cash POS, stock alerts, and request submission for enabled controlled workflows. |

A Manager account does not establish pharmacist qualification. Any qualified disposition workflow requires separately verified authorization. Synthetic pharmacist and verifier fixtures in the test environment do not introduce additional application roles or grant real professional authority.

### 1.3 Main Features Covered

- Login, logout, active-account checks, assigned roles, and session revocation.
- Product search and maintenance, batch metadata, prices, and controlled stock changes.
- FEFO allocation and exclusion of expired and expiring-today batches.
- Cash checkout, reviewed quotes, change computation, duplicate prevention, and recovery.
- Supplier records, purchase orders, linked receiving, and approved stock posting.
- Independently reviewed adjustments, returns, quarantine, and controlled dispositions.
- Supported equal-value and higher-value voluntary exchanges.
- Low-stock and expiry alerts, explicit reorder thresholds, and reminder preferences.
- Sales and inventory reports, historical transactions, and Excel/PDF export.
- Audit history, role restrictions, input validation, and fail-closed environment gates.
- Synthetic Senior Citizen/PWD workflows within the authorized test runtime.

### 1.4 Scope and Known Limits

The approved working scope is one desktop-focused English web application with Admin, Manager, and Employee access and cash-based sales. Unsupported extras from another project's template are not requirements of TGP Pharmacy.

The records distinguish local implementation from actual cloud operation. Printed transaction confirmations are internal records, not validated registered fiscal invoices. Production statutory policy, professional authorization, hardware acceptance, independent backup/restore, and actual human acceptance remain separate review items.

Returns do not automatically refund cash or restore sellable stock. Physical receipt supports the full accepted quantity rather than incremental physical receiving. Exchanges have supported and gated cases; the application does not establish the appropriate remedy for every disputed transaction.

## 2. System Testing

### 2.1 Objectives

The testing program aims to confirm that:

1. Each role can perform its permitted operations and is denied forbidden operations at both interface and server levels.
2. Product, batch, stock, payment, and report records remain consistent.
3. FEFO and Manila business-date expiry rules are applied correctly.
4. Failed or repeated requests do not create duplicate sales, payments, or stock postings.
5. Controlled requests require the appropriate independent review.
6. Invalid or stale inputs produce a clear error without partial financial or stock changes.
7. Exported figures reconcile with the applied report filters and recorded transactions.
8. Environment, credential, and feature gates refuse unsafe or unauthorized operation.
9. Remaining implementation and acceptance gaps are explicitly recorded.

### 2.2 Test Environment and Method

| Layer | Existing method | What the evidence establishes |
|---|---|---|
| Frontend | Vitest and Testing Library; component and interaction tests. | Form behavior, navigation, state, access presentation, recovery messaging, and UI contracts within the test environment. |
| Backend | Node test runner; unit, validation, HTTP, repository, and service tests. | Server rules, authorization, session behavior, request validation, and mocked or isolated service outcomes. |
| Database integration | Explicitly enabled suites against attested disposable PostgreSQL targets. | SQL behavior, transaction rollback, locks, migration contracts, and concurrency within those isolated targets. |
| Browser | Recorded Chrome journeys against the real application in the controlled test environment. | Actual browser navigation, transactions, confirmations, downloads, and supported flows in the stated runs. |
| Code quality/build | Frontend lint and production build. | Static rule checks and successful compilation; neither alone proves runtime acceptance. |
| CI configuration | GitHub Actions backend and frontend jobs. | Configured automation; default backend CI explicitly skips PostgreSQL integration. No new hosted run was checked for this document. |

Historical full local runs used Node 24.22.3 and disposable PostgreSQL 17.12 with TLS certificate and hostname checks. The shell runtime used to prepare this document is not presented as a new test environment result.

### 2.3 Test Data

Use synthetic products, supplier details, accounts, receipts, return requests, and benefit identities in the approved isolated testing environment. Do not use pharmacy operational records to manufacture test coverage.

| Data category | Scenario design |
|---|---|
| Users | Separate Employee, Manager, and Admin accounts; distinct request author and reviewer; inactive staff account. |
| Products | Multiple products with explicit unit prices, categories where confirmed, and known or unset reorder thresholds. |
| Batches | Two eligible batches with different expiry dates, an expired batch, an expiring-today batch, and insufficient-stock conditions. |
| Purchasing | An approved order with remaining units, partial delivery, final delivery, and an attempted over-receipt. |
| Sales | Exact cash, excess cash, insufficient cash, stale quote, repeated request, and lost acknowledgement. |
| Returns | Original paid receipt, partial requested quantity, previously accepted quantity, and full physical quarantine receipt. |
| Exchanges | Eligible approved/received return claim, equal-value replacement, higher-value replacement, and unsupported case. |
| Benefits | Clearly synthetic beneficiary details and test-only policy/classification evidence. |
| Reports | A known date range with independently reconcilable sale, cash, change, inventory, and exchange values. |

These are test design categories, not newly created fixtures. Temporary credentials, cookies, signing keys, database URLs, and real beneficiary identifiers must not appear in the public evidence package.

### 2.4 Status Definitions

| Status | Meaning |
|---|---|
| Pass | A recorded execution met its expected result in the named environment. |
| Fail | A recorded execution did not meet its expected result. |
| Skipped | The test runner explicitly omitted the test. |
| Not run | No execution is recorded for the stated review or environment. |
| Blocked | A prerequisite, authorization, dependency, or acceptance requirement prevents completion. |
| Documented pass | A source report records success; this document did not rerun or independently reproduce it. |
| Partial | The supported subset exists, but the full requirement remains incomplete. |
| Pending human review | Actual reviewer observations and acceptance have not been recorded. |

The TC identifiers below are new document-local scenario references. They are not identifiers copied from the reference PDF or a claim that an additional counted suite was executed.

### 2.5 Consolidated Historical Test Summary

All source reports in this subsection are dated November 22, 2026. Their results come from different scopes and must not be added together as one current test total.

| Evidence set | Frontend | Backend | Browser and additional checks |
|---|---|---|---|
| E1: Batch 15 academic MVP | 130 passed; 19 files; no failures or skips. | 237 reported entries passed; no failures or skips; permitted isolated integration enabled. | 43 Chrome groups and 64 screenshots across four runner families; lint/build passed. |
| E2: Academic cloud implementation, locally verified | 132 passed; 20 files. | 253 reported entries passed; no failures or skips; permitted SQL/concurrency included. | 18 academic Chrome checks; separate 7 operations + 3 demo groups with 13 screenshots; lint/build passed. |
| E3: Restricted SQL identity compatibility | 132 passed; 20 files. | 211 passed, 0 failed, 14 skipped; 225 reported entries. | Database integration explicitly disabled; browser journeys not rerun; lint/build passed. |
| E4: Origin-independent preflight correction | Not rerun for that correction. | 207 passed, 0 failed, 14 skipped; 221 reported entries. Targeted 80-test subset also passed. | Actual Neon read-only inspection failed at operator permissions; this is not a successful cloud deployment result. |

Backend reported entries can include parent tests, subtests, and support discovery; they are not counts of independent business journeys. The targeted 80-test preflight subset is already part of its broader run.

**Consolidated conclusion:** Existing reports support a tested synthetic academic demonstration within the recorded local scope. They do not establish a fresh pass of the current workspace, a successful live deployment, completed professional acceptance, or commercial readiness.

### 2.6 Requirements and Acceptance Coverage

The controlling requirements matrix records 63 rows: 41 locally TESTED, 8 PARTIAL, 5 BLOCKED, 0 MISSING, and 9 OUT OF SCOPE. These are requirement classifications, not test execution counts or a percentage of overall compliance.

| Requirement area | Evidence and current boundary |
|---|---|
| Access, products, batches, FEFO, cash POS | Local implemented scope is covered by recorded automated and browser validation. |
| Account lifecycle, durable preferences, linked receiving | Supported local workflows are documented; environment activation must still be checked. |
| Returns and dispositions | Independent decisions and quarantine are tested; clinical authorization and full operational SOP acceptance remain separate. |
| Benefits and exchanges | Supported synthetic workflows have local evidence; statutory production policy and deferred exchange cases remain partial or blocked. |
| Fiscal output | Internal print and PDF generation do not close registered invoicing and physical printer acceptance. |
| Hosting and recovery | Local packaging and verification do not establish live ingress, least-privilege cloud operation, or independent restore success. |
| UAT and training | Actual owner, pharmacist, accountant, evaluator, and staff acceptance are not supplied by automated tests. |

Refer to the original requirement IDs in E5 for formal traceability. The scenarios below group related behaviors for readability rather than replacing that matrix.

### 2.7 Detailed Functional Scenarios

**How to read the tables:** “Documented pass” means the cited report records coverage of the behavior family and the listed test files supply implementation-level traceability. No individual scenario in this new table was executed during document preparation. All new execution dates, tester initials, and actual observations remain unrecorded.

#### 2.7.1 Authentication and Session Management

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-01 | Each role: sign in with its valid active account. | Correct role dashboard and permitted navigation appear. | Documented pass: E1/E2 access journeys. |
| TC-02 | Unauthenticated user: submit invalid credentials or request protected data. | Login fails or protected access is denied; no business data is returned. | Documented coverage: auth HTTP and integration suites. |
| TC-03 | Admin disables or edits a staff account; reuse its old session. | Active sessions are revoked and current account state is enforced. | Documented pass: E1 account lifecycle; operations integration tests. |
| TC-04 | Signed-in user logs out; replay the earlier session. | Revoked session cannot regain access. | Documented coverage: session allowlist and authentication tests. |
| TC-05 | Repeat invalid login attempts within the configured window. | Existing limiter refuses excess requests without weakening authentication. | Documented coverage: auth HTTP test; no new lockout threshold claimed. |

Traceability: `server/test/auth-http.test.js`, `server/test/auth.integration.test.js`, `server/test/sessions.test.js`, and `client/src/accounts/accounts.test.jsx`.

#### 2.7.2 Role-Based Access

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-06 | Employee opens an Admin or management route directly. | Application redirects or denies access according to the route's permissions. | Documented pass: E1/E2 role journeys and frontend tests. |
| TC-07 | Employee calls a management write endpoint directly. | Server denies the request; hidden navigation is not the only control. | Documented coverage: accounts, approvals, and workflow HTTP tests. |
| TC-08 | Manager requests Admin accounts or extended Admin reports. | Server and interface enforce the applicable Admin restriction. | Documented coverage: account/report tests and role journeys. |
| TC-09 | Employee reads product or batch results. | Permitted operational information is visible; management cost fields remain protected. | Documented coverage: inventory tests and E5 role-cost requirement. |

Traceability: `client/src/App.test.jsx`, `client/src/inventory/inventory.test.jsx`, `server/test/accounts-http.test.js`, and `server/test/approvals-http.test.js`.

#### 2.7.3 Products and Batches

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-10 | Manager/Admin creates and edits a product with valid fields. | Product metadata is saved and can be searched. | Documented pass: E1/E2 catalog and operations coverage. |
| TC-11 | Search by product/generic name and apply category or stock filters. | Results match the applied search and filter contract. | Documented coverage: inventory validation/integration and UI tests. |
| TC-12 | Submit missing required fields, invalid prices, or excessive text. | Server rejects invalid values without a partial save. | Documented coverage: inventory validation tests. |
| TC-13 | Manager/Admin adds a zero-stock batch and edits metadata. | Metadata is saved; on-hand quantity is not directly increased. | Documented coverage: inventory and purchasing integration tests. |
| TC-14 | Attempt direct quantity editing through a metadata operation. | Unsupported quantity change is refused. | Documented coverage: E5 batch-control requirement and inventory tests. |

Traceability: `server/test/inventory-validation.test.js`, `server/test/inventory.integration.test.js`, and `client/src/inventory/inventory.test.jsx`.

#### 2.7.4 Stock Alerts and Reorder Thresholds

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-15 | Compare quantities below, equal to, and above an explicit reorder level. | Low-stock status uses the configured comparison, including equality. | Documented coverage: threshold and inventory tests. |
| TC-16 | Admin saves zero, then explicitly unsets the threshold. | Zero remains a configured value; unset is not treated as zero. | Documented pass: E1/E5 threshold behavior. |
| TC-17 | Check expiry around Manila midnight, month-end, and leap-year boundaries. | Upcoming expiry uses three calendar months; today and expired are separate. | Documented coverage: expiry-policy tests and browser alerts. |
| TC-18 | Compare recorded stock and within-date quantities. | Expired/today quantities are excluded from within-date figures; saleability is separately checked. | Documented pass: E1/E5 inventory measures. |

Traceability: `server/test/thresholds-http.test.js`, `server/test/expiry-policy.test.js`, and `client/src/pages/core-management.test.jsx`.

#### 2.7.5 Cash Sales and FEFO

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-19 | Cashier searches products, adds items, changes quantities, and reviews total. | A server-reviewed quote represents the current cart. | Documented coverage: frontend POS and server quote tests. |
| TC-20 | Complete a sale using exact or excess cash. | One sale/payment is recorded; change and stock deductions reconcile. | Documented pass: E1 regular Chrome and database tests. |
| TC-21 | Submit insufficient cash or insufficient available stock. | Sale is rejected without partial payment or stock posting. | Documented coverage: POS validation, recovery, and integration. |
| TC-22 | Sell a product with multiple eligible batches. | Earliest eligible expiry is allocated first; expired/today stock is excluded. | Documented pass: FEFO and expiry checks in E1. |
| TC-23 | Change price, eligible batch, expiry, or business date after quote review. | Stale quote cannot post; a fresh explicit review is required. | Documented coverage: named POS recovery tests. |
| TC-24 | Retry the same checkout or submit concurrently against limited stock. | No duplicate sale or overselling within the protected transaction protocol. | Documented pass: isolated concurrency and idempotency coverage. |

Traceability: `client/src/pos.test.jsx`, `server/test/pos-validation.test.js`, `server/test/pos.integration.test.js`, and `server/test/pos-recovery.test.js`.

#### 2.7.6 Transaction Recovery and Confirmations

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-25 | Lose the checkout response, reload, and check the saved reference. | Original paid receipt is recovered without a replacement sale. | Documented coverage: frontend and server recovery tests. |
| TC-26 | Resolve an unused rejected checkout; correct cash/cart and review again. | Only confirmed closure permits correction; delayed old requests cannot post. | Documented coverage: POS recovery tests and historical POS-001 correction. |
| TC-27 | Make browser storage unavailable before checkout. | Submission is blocked if the recovery reference cannot be safely retained. | Documented coverage: frontend storage-failure test. |
| TC-28 | Open, close, reopen, and print a completed confirmation. | Same transaction is displayed; no additional checkout occurs. | Documented pass: receipt-dialog tests and E1 browser confirmation/print scope. |

Traceability: `client/src/pos.test.jsx`, `server/test/pos-recovery.test.js`, and E6 historical POS-001 entry.

#### 2.7.7 Suppliers, Purchasing, and Stock-in

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-29 | Manager/Admin creates or edits a supplier and permitted optional details. | Saved supplier can be selected for purchasing. | Documented pass: E1 operations and supplier metadata coverage. |
| TC-30 | Create and approve a purchase order. | Approved order exists; inventory does not increase from PO approval. | Documented pass: purchasing integration and browser journeys. |
| TC-31 | Save a pending delivery, then approve it. | Pending save does not add on-hand stock; approval posts once. | Documented pass: stock-in transaction tests. |
| TC-32 | Record partial and final deliveries against an approved order. | Approved received and remaining units reconcile with order quantities. | Documented pass: E1/E2 linked receiving coverage. |
| TC-33 | Attempt over-receipt, duplicate posting, or an uncertain delivery retry. | Invalid/repeated posting is prevented; recovery uses the stored reference. | Documented coverage: operations/purchasing integration and UI tests. |

Traceability: `server/test/purchasing.integration.test.js`, `server/test/operations.integration.test.js`, and `client/src/purchasing/operations.test.jsx`.

#### 2.7.8 Adjustments, Returns, and Dispositions

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-34 | Employee submits an original-batch adjustment with signed quantity and reason. | Request is recorded; inventory is unchanged before approval. | Documented pass: E1 controlled workflow coverage. |
| TC-35 | Request author tries to approve their own controlled request. | Self-review is refused; a distinct permitted reviewer is required. | Documented pass: independent review checks. |
| TC-36 | Reviewer approves/rejects an adjustment, then repeats the decision. | Supported decision is recorded atomically; duplicate posting is prevented. | Documented coverage: workflow HTTP and integration tests. |
| TC-37 | Submit a receipt-linked return and exceed remaining returnable units. | Valid request is traceable; acceptance cannot exceed cumulative permitted quantities. | Documented pass: return quantity and concurrency coverage. |
| TC-38 | Approve a return and confirm full physical receipt. | Returned units enter quarantine once; no automatic refund or sellable restoration. | Documented pass: E1 return/quarantine scenarios. |
| TC-39 | Request destruction, supplier return, or enabled qualified restock. | Disposition consumes eligible quarantine quantities under its review rules. | Documented pass for synthetic scope; real clinical SOP review pending. |

Traceability: `server/test/workflows-http.test.js`, `server/test/workflow-migrations.integration.test.js`, `server/test/prepared-workflows.integration.test.js`, and `client/src/workflows/workflows.test.jsx`.

#### 2.7.9 Benefits and Product Exchanges

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-40 | In the attested test runtime, prepare a synthetic Senior/PWD sale with supported evidence. | Supported calculation and financial snapshot reconcile with reviewed policy. | Documented pass: E1 nine-group benefits run; E2 academic checks. |
| TC-41 | Use unknown classification, invalid evidence, or an unavailable runtime. | Benefit workflow fails closed; normal pricing is not silently substituted. | Documented coverage: local-benefit and prepared-benefit tests. |
| TC-42 | Submit an eligible equal-value or higher-value voluntary replacement. | Quote separates return value, replacement value, and additional cash. | Documented pass: E1 seven-group exchange run. |
| TC-43 | Independently approve and complete an exchange; retry the same operation. | One protected posting; only required additional cash is collected. | Documented coverage: exchange integration and concurrency tests. |
| TC-44 | Attempt a lower-value, statutory, discounted, prescription, or unsupported chain-return case. | Applicable unsupported path remains gated or referred for authorized handling. | Supported boundary documented in E1/E5; full scope remains partial. |

Traceability: `server/test/local-benefits.integration.test.js`, `server/test/local-benefit-calculation.test.js`, `server/test/prepared-benefits.test.js`, `server/test/exchanges.integration.test.js`, and `client/src/workflows/Exchanges.test.jsx`.

#### 2.7.10 Reports, Accounts, Preferences, and Interface

| ID | Role and steps | Expected result | Evidence assessment |
|---|---|---|---|
| TC-45 | Apply report date/group/receipt filters and open transaction details. | Authorized results match the filter contract and Manila dates. | Documented pass: E1/E2 reports and receipt-history coverage. |
| TC-46 | Download supported Excel/PDF reports and reconcile rows/totals. | Export matches server filters; protected beneficiary identifiers are excluded. | Documented pass: real export/browser checks and export tests. |
| TC-47 | Compare original paid sales, return decisions, exchange cash, and profit estimates. | Reports retain their documented accounting boundaries; no invented cash reversal or double ordinary sale. | Documented pass for supported reconciliation; full accounting acceptance pending. |
| TC-48 | Admin creates/edits/reactivates staff; another role tries the same operation. | Supported lifecycle works for Admin; forbidden access and protected Admin takeover are refused. | Documented pass: account lifecycle and operations suites. |
| TC-49 | Admin changes reminder preference in one session, then uses another. | Durable mode persists; stale updates are rejected; safety restrictions remain. | Documented pass for enabled durable mode; fallback is browser-local. |
| TC-50 | Use navigation with keyboard and narrow viewport; inspect empty charts. | Focus is contained/restored; navigation closes correctly; empty states show no sample data. | Documented coverage: layout tests. Physical-device usability not certified. |

Traceability: `server/test/reports.integration.test.js`, `server/test/report-exports.test.js`, `server/test/accounts-http.test.js`, `client/src/reports/reports.test.jsx`, `client/src/notifications/preferences.test.jsx`, and `client/src/components/layout.test.jsx`.

**Scenario-table summary:** 50 documented review scenarios; 0 newly executed for this document. No new scenario-level pass rate is calculated.

### 2.8 Security and Privacy Review

This is a technical evidence inventory, not a legal compliance certification. Privacy and retention policies require the appropriate project and business review.

| ID | Control | Available evidence | Boundary or remaining check |
|---|---|---|---|
| SEC-01 | Password hashing | Session tests explicitly verify independently salted Argon2id hashes and password verification. | No plaintext password or actual hash is included here. |
| SEC-02 | Password input rules | Staff forms specify 12–128 characters; server authentication validation has separate tests. | Do not copy the other project's password policy. |
| SEC-03 | Signed session validation | JWT allowlist tests cover expiry, signature, algorithm, issuer, audience, and revocation. | Process restart and multi-instance operational behavior require their own deployment assessment. |
| SEC-04 | Current role/status enforcement | Account lifecycle and HTTP suites cover denial and revoked sessions. | Interface hiding alone is insufficient. |
| SEC-05 | Cookie, origin, and CSRF boundaries | Authentication HTTP tests cover production Secure cookies and origin/CSRF checks. | Actual hosting/proxy/cookie operation needs live-environment verification. |
| SEC-06 | Login abuse controls | Existing HTTP tests exercise the configured limiter. | No new load test or security penetration test was run. |
| SEC-07 | Input and query safety | Validation suites and repository tests cover required fields, strict payloads, numbers, and query contracts. | No independent full penetration-test certification is claimed. |
| SEC-08 | Atomic financial and stock changes | Isolated SQL tests cover rollback, concurrent actions, idempotency, and audit failures. | Mocks and default CI alone do not establish real SQL guarantees. |
| SEC-09 | Data minimization and exports | Reports distinguish permitted fields and omit protected beneficiary identifiers. | Actual retention, export storage, and disclosure policy remain business review matters. |
| SEC-10 | Secrets and evidence handling | Existing QA reports record sensitive-path checks and private test manifests excluded from public evidence. | No new comprehensive secret scan was performed here; private configuration was not opened. |
| SEC-11 | Database TLS and runtime identity | E2/E3 cover verified identities and refusal of forged/elevated runtime capabilities. | Local fixtures do not certify actual Neon privilege configuration. |
| SEC-12 | Production activation gates | Synthetic capabilities and runtime verification restrict enabled benefits and workflows. | Creating a documentation file does not activate a feature or authorize a deployment. |

### 2.9 Limits of the Available Evidence

- No tests were rerun for this document, so historical reports are not a certification of every file currently in the workspace.
- The default GitHub Actions backend job skips PostgreSQL integration. A green default CI run cannot stand in for isolated SQL/concurrency testing.
- The restricted-role regression deliberately skipped 14 entries; those skips are not failures or passes.
- Existing reports contain a failed actual Neon operator-permission inspection. Later name-compatibility support does not itself prove that the actual privileges were corrected.
- The academic implementation's HTTPS bridge and synthetic cloud identity checks do not establish actual Railway ingress or browser-to-host behavior.
- Docker runtime, representative load, independent backup/restore, physical printer results, and actual signed UAT are not established by the cited passing suites.
- Automated or emulated interface coverage does not establish completed testing on real phones or all browsers.
- No dependency audit was run for this document; no current vulnerability total is asserted.

### 2.10 Consolidated Review Record

The completed record below describes this documentation review. Historical test executions retain their original evidence and dates; they are not represented as a new test run.

| Field | Recorded answer |
|---|---|
| Scenario ID and requirement reference | TC-01 to TC-50; grouped against the 63-row requirements matrix in E5. These are document-local review references. |
| Tester and role | Documentation consolidation prepared for the TGP Pharmacy Project Team. Individual historical test executors are not identified in the reviewed evidence; no new execution is attributed to a named tester. |
| Date/time, Asia/Manila | Documentation review: November 24, 2026. Referenced QA reports: November 22, 2026. Individual execution times are not consolidated in this record. |
| Commit/build and environment | Separate historical builds and scopes in E1–E4; no single combined build is certified. Local/disposable PostgreSQL validation is distinguished from the actual failed Neon preflight inspection. |
| Browser/device or API tool | Historical Chrome journeys, Vitest/Testing Library, and Node HTTP/integration tests. No browser journey or API test was executed for this documentation review. |
| Synthetic preconditions and input | Role-separated synthetic accounts, products, batches, supplier deliveries, cash transactions, returns, and test-only benefit identities as described in Section 2.3. No fixtures were created for this review. |
| Expected result | Supported workflows satisfy their recorded role, stock, payment, independent-review, recovery, and reporting contracts; unavailable or unauthorized paths fail closed. |
| Actual observation | E1/E2 record successful scoped local regression and browser validation. E3 records 211 backend passes and 14 skips. E4 records a failed actual Neon operator-permission inspection. These remain separate results. |
| Status: Pass / Fail / Blocked / Not run | Documentation review completed. New application execution: Not run. Historical results: as recorded in Section 2.5. Human acceptance and live readiness: Pending or blocked as specified in Section 4. |
| Evidence path and linked finding | E1–E9 in Section 5; POS-001, ENV-PREFLIGHT-01, QA-DOCKER-01, QA-RECOVERY-01, REQ-EXCHANGE-01, and UAT-001 in Section 3.3. |

## 3. Bug Logging

### 3.1 Logging Procedure

1. Execute the scenario in its authorized environment and record the actual result.
2. For a failure, assign a finding ID and capture the role, steps, input, expected result, actual result, and environment.
3. Attach a redacted screenshot, test output, or non-sensitive transaction reference.
4. Classify the finding as a defect, implementation gap, environment issue, or acceptance/policy decision.
5. Assign an actual owner and priority when the team makes that decision.
6. After an authorized fix, rerun the failed case and affected regression checks.
7. Record the verified environment and evidence before closing the finding for that environment.

This procedure is supplied for future use. No issue was opened, assigned, closed, or sent to another person while preparing the document.

### 3.2 Severity and Lifecycle

| Severity | Suggested classification |
|---|---|
| Critical | Unauthorized access, financial or stock corruption, or a failure preventing core operations with no safe recovery. |
| High | A major workflow is blocked or can produce a materially wrong outcome. |
| Medium | A meaningful function is impaired but a safe operational alternative exists. |
| Low | Wording, presentation, or a minor usability issue with limited operational impact. |

Suggested lifecycle: **Open → Investigating → Fixed in code → Verified in named environment → Closed for that scope**. Use **Blocked**, **Pending acceptance**, or **Known limitation** where appropriate. Record **Accepted risk** only after an actual authorized decision; this report does not accept risk on anyone's behalf.

### 3.3 Consolidated Finding Register

This table summarizes existing records. It does not claim that these issues were newly discovered or fixed during documentation work. Historical entries are interpreted with their later evidence rather than copied as current unresolved defects.

| ID | Finding and evidence | Recorded state and remaining boundary |
|---|---|---|
| POS-001 | Rejected cash/stock checkout could keep the cashier locked without a safe correction flow. E6 describes durable closure and recovery corrections. | Later local recovery and integration evidence covers the correction. No new live retest is claimed. |
| QA-001 | Earlier QA lacked enabled PostgreSQL integration. | E1/E2 supply later isolated SQL evidence; default hosted CI still skips integration. This is an ongoing CI coverage distinction, not proof that local SQL was never tested. |
| QA-002 | Earlier browser evidence was absent. | Superseded for the recorded local scope by E1/E2 Chrome evidence. Human/device acceptance remains separate. |
| OPS-001 | Sessions and limits have process-local operational behavior. | Known operating boundary; restart reauthentication and hosting topology need review. No automatic risk acceptance is recorded. |
| COMP-001 | Statutory production and fiscal output acceptance remain incomplete. | Synthetic local benefit posting exists; live policy approval and registered invoice acceptance remain blocked. |
| ENV-PREFLIGHT-01 | Actual academic Neon inspection failed on operator permissions, E4. | Open environment finding in the reviewed reports; E3 compatibility work does not certify actual ACL or ownership correction. |
| QA-DOCKER-01 | Linux Docker runtime was unavailable for execution. | Not executed in E1/E2; copied-resource/build checks do not close it. |
| QA-RECOVERY-01 | Independent backup/restore and recovery objectives lack measured operational evidence. | Blocked/pending in E5 requirement R53. |
| REQ-EXCHANGE-01 | Deferred lower-value/statutory/discounted/prescription and chain-return cases. | Partial in E5 requirement R63; supported voluntary exchanges have local evidence. |
| UAT-001 | Actual owner/pharmacist/accountant acceptance and training remain unrecorded. | Pending in E5 requirement R56 and E7; no signature is inferred. |

### 3.4 Historical Defect Example: POS-001

| Field | Recorded information |
|---|---|
| Title | Cashier cannot safely correct a rejected or uncertain checkout. |
| Historical severity | High; cashier workflow. |
| Reproduction | Submit insufficient cash or encounter changed stock; checkout remains locked while its outcome must be resolved. |
| Expected result | Confirm the original outcome; recover the paid receipt or close an unused attempt before correction. |
| Historical actual result | Saved attempt could keep cart/payment locked without a normal safe correction path. |
| Recorded correction | Durable checkout closure and shared transaction locking; explicit resolve returns the paid receipt or safely closes only an unused reference. |
| Regression evidence | Server recovery tests cover underpayment, stock changes, delayed retries, concurrency, owner isolation, audit failure, and lost commit response. Frontend tests cover preserved references, re-review, locked uncertainty, and receipt recovery. |
| Later status | Supported correction has later documented local test coverage in E1/E2. |
| Live acceptance | Not established by this document. |

### 3.5 Completed Historical Bug Record

This record is populated from the existing POS-001 evidence. Missing historical ownership or closure details are explicitly identified rather than inferred.

| Field | Recorded answer |
|---|---|
| Bug ID / title | POS-001 — Rejected or uncertain checkout prevents safe cashier correction. |
| Type / severity / priority | Functional recovery defect; historical severity: High. A separate team-assigned priority is not recorded. |
| Reported by / date | Existing finalization bug register, recorded November 20, 2026. Individual reporter name is not recorded. Consolidated into this document on November 24, 2026. |
| Environment / build / browser | Historical local TGP POS application and recovery test suites. Later Batch 15 validation used Node 24.22.3, disposable PostgreSQL 17.12, and Chrome journeys; no new live build/browser retest is claimed. |
| Account role and synthetic preconditions | Signed-in cashier with a reviewed cart and saved checkout reference; insufficient cash, changed stock, or an uncertain response prevents normal completion. |
| Steps to reproduce | Prepare and review a cart; submit insufficient cash or encounter a stock change; inspect the locked saved attempt; attempt to correct the cart/payment before its prior outcome is safely resolved. |
| Expected result | Recover an existing paid transaction or confirm durable closure of an unused attempt before unlocking editing. Re-review the corrected cart and prevent delayed old requests from posting. |
| Actual result | Historical defect: saved cart/payment remained locked without a normal safe correction path. Discarding the attempt could allow a delayed original request to post. |
| Redacted evidence / test ID | E6 POS-001 entry; server/test/pos-recovery.test.js; client/src/pos.test.jsx; TC-25 to TC-27 in this document. No private credentials or transaction identifiers are included. |
| Root cause / proposed correction | Recovery lacked a safe confirmed-closure path. Recorded correction uses durable checkout closure and existing transaction locking; resolve returns the original paid receipt or closes only an unused reference. |
| Assigned owner / status | Individual assignee is not recorded. Fixed in code with later documented local regression coverage; deployment-specific verification is not established here. |
| Retest date, environment, and result | Later November 22, 2026 local reports E1/E2 record successful regression, isolated integration, and browser coverage of supported recovery behavior. No retest was performed on November 24 for this document. |
| Closure decision and reviewer | Local correction is supported by recorded automated evidence. A named closure reviewer and live-environment closure decision are not recorded; no additional closure is asserted. |

## 4. Acceptance and Review Record

### 4.1 Overall Assessment

The reviewed records support presentation of the tested academic subset using synthetic data and disclosed limits. Successful tests do not establish that every original requirement is complete or accepted. The requirements matrix retains partial and blocked rows.

No new production readiness decision is made by this document. A document preparation date is not a new test date, and an exported PDF is not a reviewer's signature.

### 4.2 Pending Review Items

| Review area | Required observation or decision | Current record |
|---|---|---|
| Owner/evaluator | Observe supported workflows and acknowledge accepted academic scope and residual gaps. | Pending actual review. |
| Pharmacist | Review real qualification evidence, stock handling, returns, quarantine, and disposition SOP. | Pending professional acceptance. |
| Accountant/authorized reviewer | Validate branch-specific statutory policy, reporting interpretation, and fiscal document requirements. | Pending. |
| Operators/staff | Complete hands-on role workflows and record training results. | Pending. |
| Infrastructure | Verify actual runtime identity, cloud permissions, ingress, cookies, backups, restore, and recovery. | Not established by local passing tests. |
| Hardware | Verify the actual printer, paper layout, and operational output. | Not performed in the cited local acceptance record. |

### 4.3 Acceptance Status Record

All fields below are completed with the available acceptance status. No signed human acceptance was supplied in the reviewed records, so reviewer identities and dates are explicitly marked as unrecorded. This status record is not a substitute for actual signatures.

| Reviewer | Name | Date | Decision / evidence |
|---|---|---|---|
| Project QA representative | Individual QA signatory not recorded. | Formal sign-off date not recorded; evidence consolidated November 24, 2026. | Existing automated QA evidence is documented. Actual representative sign-off remains pending. |
| Owner / authorized client | Authorized acceptance signatory not recorded. | Acceptance date not recorded. | Pending observation and acceptance of the demonstrated academic scope and disclosed limitations; E7 remains unsigned. |
| Pharmacist reviewer | Qualified reviewer identity not recorded. | Professional review date not recorded. | Pending review of qualification evidence, medicine handling, quarantine, and disposition SOP. Synthetic fixtures do not provide real authorization. |
| Accountant / financial reviewer | Authorized financial reviewer not recorded. | Financial acceptance date not recorded. | Pending validation of statutory policy, accounting treatment, and fiscal document requirements. |
| Subject evaluator / adviser | Evaluator/adviser identity not recorded. | Evaluation date not recorded. | Pending actual assessment against the subject's requirements and submission criteria. |

Accepted scope: Formal client/evaluator acceptance is pending. The documented demonstration scope is the locally tested synthetic academic subset: role-based access, products/batches, cash POS and FEFO, purchasing/receiving, supported controlled workflows, reporting, and explicitly enabled test-only benefits/exchanges. This description does not record a new approval or commercial authorization.

Outstanding findings and conditions: E5 retains 8 PARTIAL and 5 BLOCKED requirements. Remaining conditions include actual human UAT/training; statutory and fiscal validation; real pharmacist authorization/SOP; deferred exchange cases; actual cloud permissions/runtime verification; independent backup/restore; Docker runtime; and physical printer acceptance. Refer to Sections 2.9, 3.3, and 4.2 for evidence boundaries and pending actions.

## 5. Evidence References

All project paths below are relative to the repository root. The PDF reference is a structural example, not evidence of TGP test results.

| Key | Project evidence |
|---|---|
| E1 | `docs/phase4/BATCH15_RESULTS.md` — academic MVP scope, exact local regression/browser counts, limitations, and retained evidence descriptions. |
| E2 | `docs/phase4/ACADEMIC_CLOUD_IMPLEMENTATION_RESULTS.md` — dedicated academic runtime implementation and local validation; actual hosting not certified. |
| E3 | `docs/phase4/ACADEMIC_RESTRICTED_RUNTIME_RESULTS.md` — restricted identity compatibility; 211 passed / 14 skipped backend result and unverified actual cloud privileges. |
| E4 | `docs/phase4/ACADEMIC_NEON_ORIGIN_INSPECTION_RESULTS.md` — origin-free preflight correction, isolated regression results, and failed actual operator-permission inspection. |
| E5 | `docs/phase4/FINAL_REQUIREMENTS_MATRIX.md` — 63-row requirements classification and residual gaps. |
| E6 | `docs/BUG_LOG.md` — dated historical defects, limitations, corrections, and retest boundaries. |
| E7 | `docs/phase4/BATCH15_ACCEPTANCE_CHECKLIST.md` and `docs/phase4/UAT_CHECKLIST.md` — unsigned human review scenarios and acceptance requirements. |
| E8 | `.github/workflows/ci.yml`, `client/package.json`, and `server/package.json` — configured scripts and CI coverage boundaries. |
| E9 | `client/src/**/*.test.*` and `server/test/*.test.js` — existing automated test definitions; specific paths are listed with each scenario family. |
| Format reference | Supplied `QA & Testing Documentation.pdf`, 23 pages, Second Daze Apparel. Used only to guide document organization. |

*End of QA & Testing Documentation*
