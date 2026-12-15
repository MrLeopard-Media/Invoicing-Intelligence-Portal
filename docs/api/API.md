# API contract v1

Status: target REST design; these `/api/v1` endpoints are not implemented. The foundation currently uses Next.js Server Actions and [Supabase RPCs](../operations/FOUNDATION.md), with page-based company pagination and optimistic versions. The REST idempotency/cursor contract below is future work. Base path `/api/v1`. JSON over HTTPS; verified Supabase bearer token required except health. API derives user/workspace from validated membership, never from trusted client role fields. Standard users can act only on assigned seller/selected company; counterparty directory is a restricted projection.

## Implemented V1 calls

Next.js pages use server actions and authenticated Supabase RPCs. The [V1 guide](../operations/V1.md) describes input limits and scopes. See [SQL definitions](../../supabase/migrations/202612150001_portal.sql) for the exact JSON fields and grants.

| Route | RPC or action | Outcome |
| --- | --- | --- |
| /companies/import | portal_registration_keys(), portal_import(p_request, p_profiles) | Admin duplicate preview and atomic import. Retry with the same UUID and payload. |
| /services | portal_directory(), portal_services(p_company, p_buy) | Counterparty projection and scoped directional services. |
| /services | portal_save_service(p_data), propose(input) | Admin versioned save or optional unsaved Gemini draft via server action. |
| /admin | portal_history(p_rows) | Admin billing import. Omit rows for coverage summary. |
| /checks/new | portal_submit_check(p_request, p_input) | Scoped seller, buyer, currency, integer minor-unit total and lines with id, version and amount. Returns a snapshot UUID. |
| /checks and /checks/[id] | portal_checks(p_id, p_page) | Scoped snapshots and stale indicators, 25 per page. |
| /checks/[id] | portal_review(p_id, p_decision, p_note) | One final admin decision per snapshot. Options are reviewed, rejected or needs_info. |

## Planned REST behavior

- UUID IDs. UTC ISO-8601 timestamps. Money is a decimal-string integer of minor units plus uppercase currency and exponent. Decimal arithmetic stays server-side.
- Cursor pagination: `limit` 1–100 (default 25), opaque `cursor`; response `{data, next_cursor}`. Stable sort `(created_at,id)` or documented domain order.
- Every write accepts `Idempotency-Key`; scope by workspace + actor + operation. Persist request hash/result; same key/same request returns original result, different request returns 409. Job keys persist for job lifetime; other requests retain at least 24 hours (production command table to implement).
- Revisioned edits require `If-Match`/row version. Stale versions return 409. Archive through explicit commands; no deletion of historical assessment evidence.
- Errors: `{error:{code,message,field_errors?,request_id}}`; no raw SQL/model/provider/secret output.
- 400 malformed, 401 unauthenticated, 403 authorized identity but forbidden action, 404 unavailable/scoped object, 409 stale/duplicate conflict, 413 upload too large, 422 domain invalid, 429 rate/budget limit, 503 dependency unavailable.
- Background work returns 202 `{job_id,status_url,events_url}`; creation 201; reads/updates 200; archive 204. Model failure produces durable failed/needs-review state, not a false success.

## Endpoint inventory

| Method and path | Role | Request / behavior |
| --- | --- | --- |
| `GET /health` | Public | Minimal liveness; no infrastructure secrets. |
| `GET /me` | User/Admin | Membership and assigned-company summary. |
| `GET /users` | Admin | Workspace members, paginated. |
| `POST /users/invitations` | Admin | Email, role; invite through Supabase Auth. |
| `PATCH /users/{userId}` | Admin | Role/active status, expected version; prevent removing last active admin. |
| `PUT /users/{userId}/companies` | Admin | Exact company ID set and expected assignment revision; audit diff. |
| `GET /companies` | User/Admin | Assigned/full authorized profiles only. |
| `GET /counterparties` | User/Admin | Minimal name/ID/jurisdiction search across workspace. |
| `POST /companies` | Admin | Company input below; create first revision. |
| `GET /companies/{companyId}` | Scoped | Full authorized profile/currentness. |
| `PATCH /companies/{companyId}` | Admin | Revisioned change; schedule invalidation. |
| `POST /companies/{companyId}/archive` | Admin | Archive with reason/version, preserve history. |
| `POST /imports` | Admin | Kind companies/catalog/transactions, private upload reference; parse/preview job. |
| `GET /imports/{importId}` | Admin | Preview, row errors, duplicate counts, normalized mappings. |
| `POST /imports/{importId}/commit` | Admin | Preview hash, selected valid rows, explicit confirmation; idempotent job. |
| `POST /companies/{companyId}/uploads` | Admin | Name, MIME, size; authorize private upload and return source ID. |
| `POST /sources/{sourceId}/complete` | Admin | Verify actual object/hash and queue parsing. |
| `GET /companies/{companyId}/sources` | Scoped | Status, provenance and permitted download action. |
| `POST /companies/{companyId}/crawl` | Admin | Website/shop source IDs and bounded crawl options. |
| `POST /companies/{companyId}/mapping-jobs` | Admin | Initial generation, profile version, budget limit. |
| `GET /companies/{companyId}/maps?direction=sales` | Scoped | Approved/current edges and minimal counterparty projection; expenses reverses perspective. |
| `POST /relationships` | Admin | Seller, buyer, category/rationale/evidence; create manual revision. |
| `PATCH /relationships/{relationshipId}` | Admin | New revision, reason and expected version. |
| `PUT /relationships/{relationshipId}/lock` | Admin | Locked boolean, reason, expected version. |
| `POST /companies/{companyId}/regeneration-previews` | Admin | Kind maps/descriptions, direction, preserve_locked; counts/hash/expiring challenge. |
| `POST /regenerations/{previewId}/acknowledge` | Admin | First confirmation of exact preview; returns single-use commit token. |
| `POST /regenerations/{previewId}/commit` | Admin | Second confirmation, token and preview hash; check versions then queue. |
| `POST /companies/{companyId}/description-jobs` | Admin | Direction, target_count, category scope, evidence version, budget. |
| `GET /companies/{companyId}/descriptions` | Scoped | Direction/category/status filters, cursor. |
| `POST /companies/{companyId}/descriptions` | Admin | Manual description with evidence. |
| `PATCH /descriptions/{descriptionId}` | Admin | New version of title/body/category, reason. |
| `PUT /descriptions/{descriptionId}/lock` | Admin | Locked boolean/reason/version. |
| `POST /lookup` | Scoped | Company, sell/buy, category/query; compatible pairings with exact revisions. |
| `POST /assessments` | Scoped | Frozen proposed invoice input; asynchronous evaluation. |
| `GET /assessments/{assessmentId}` | Scoped | Inputs, result, review, freshness and limitations. |
| `POST /assessments/{assessmentId}/review-requests` | Scoped | Request human review / optional map save; no direct publication. |
| `POST /assessments/{assessmentId}/decisions` | Admin reviewer | Result ID, approve/reject/request_info, evidence-backed reason. |
| `POST /assessments/{assessmentId}/save-relationship` | Admin | Current approved result/version; creates or revisions permanent edge. |
| `GET /companies/{companyId}/network` | Scoped | Direction/category/risk, depth 1–2, bounded nodes/edges. |
| `GET /jobs/{jobId}` | Scoped | Durable counts/status/errors, cost and safe retry action. |
| `GET /jobs/{jobId}/events` | Scoped | SSE with event IDs and `Last-Event-ID`; reauthorize. |
| `POST /jobs/{jobId}/cancel` | Admin or own allowed job | Cooperative cancel. |
| `POST /jobs/{jobId}/retry` | Admin or own allowed job | Retry failed items only, unchanged input/budget or conflict. |
| `POST /exports` | Scoped | Kind assessment_pdf/assessment_csv/contract_draft, resource/revision; job. Contract draft admin-only initially. |
| `GET /exports/{exportId}` | Scoped | Status and short-lived authorized URL. |
| `GET /audit-events` | Admin | Actor/action/entity/date filters and cursor. |
| `GET /rulesets`, `POST /rulesets` | Admin reviewer | Versioned effective policy and provenance; never overwrite active policy. |
| `GET /pricing-benchmarks`, `POST /pricing-benchmarks` | Admin reviewer | Reviewed pricing data and validity. |

Import preview and regeneration challenge persistence can use typed job payloads initially; production migrations should add dedicated command/preview tables when required for concurrency and expiry. This inventory is the implementation contract, not a claim that the relational draft includes every operational table.

## Representative payloads

Company create (IDs in examples are placeholders, not actual records):

```json
{
  "legal_name": "Example Services Ltd",
  "registration_number": "EX-001",
  "registration_jurisdiction": "EX",
  "registered_address": {"line1":"Example address","country":"EX"},
  "tax_jurisdictions": ["EX"],
  "registered_activities": "Documented software development services",
  "website_url": "https://example.com",
  "shop_url": null,
  "contact_email": "office@example.com"
}
```

Pre-flight request:

```json
{
  "seller_id": "<uuid>",
  "buyer_id": "<uuid>",
  "amount_minor": "125000",
  "currency": "EUR",
  "currency_exponent": 2,
  "amount_basis": "gross",
  "items": [
    {"description_id":"<uuid>","description_version":3,"quantity":"1","unit":"project"}
  ]
}
```

The server validates exponent against configured currency data, not the client's assertion. It loads the exact description and snapshots its text. A stale or non-sales revision returns 409/422. A buyer outside the workspace returns 404. Unknown historical coverage remains visible even on a mapped pair.

Result shape:

```json
{
  "assessment_id":"<uuid>",
  "result_id":"<uuid>",
  "recommendation":"needs_review",
  "human_review_status":"pending",
  "map_match":"unmapped",
  "checks":[{"dimension":"pricing","status":"unknown","reason":"No reviewed benchmark","evidence_ids":[]}],
  "allocations":[],
  "description_advice":[{"position":1,"action":"keep","reason":"Supported deliverable"}],
  "alternatives":[],
  "limitations":["Historical transactions not supplied"],
  "input_hash":"<sha256>",
  "ruleset_version":"<version>",
  "model_version":"<provider-model-version>",
  "stale":false
}
```

Allocation rows contain `position`, `amount_minor` string, `basis_points` integer, pricing references and rationale. Empty allocations indicate insufficient evidence, not zero-valued approval. UI must not infer approval from HTTP 200 or job success.

SSE event:

```text
id: 42
event: progress
data: {"job_id":"<uuid>","status":"running","total":198,"succeeded":41,"failed":1,"skipped":0,"awaiting_review":8}
```

## Command invariants

Membership/assignment edits, publication, review and map-saving execute through transactions with audit writes. Validate expected revisions and locks inside the transaction. Store confirmation tokens hashed, actor/workspace-bound, short-lived and single-use; two frontend dialogs without backend enforcement are insufficient. Model output never directly executes a command. Pre-flight and export mutations recheck access and input currentness at completion.

Implementation task P01 must turn these contracts into OpenAPI and shared validation schemas. Keep route tests and generated client types synchronized with the implemented OpenAPI; a hand-written design inventory is not an API conformance test.
