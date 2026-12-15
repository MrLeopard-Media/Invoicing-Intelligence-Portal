# System architecture and user experience

Status: full-system target architecture below. The implemented first slice is a single Next.js application with custom CSS and Supabase RPCs; see [foundation architecture](../operations/FOUNDATION.md). A separate NestJS service, worker, Redis and the monorepo layout remain planned. Long-running ingestion and AI jobs must stay outside browser requests.

```mermaid
flowchart TB
  Browser[Next.js user interface] --> Auth[Supabase Auth]
  Browser --> API[NestJS API: JWT, authorization, validation]
  API --> DB[(Supabase PostgreSQL)]
  API --> Storage[Private Supabase Storage]
  API --> Outbox[Transactional job outbox]
  Outbox --> Queue[Redis / BullMQ]
  Queue --> Worker[Node worker]
  Worker --> Scrape[Isolated website fetch and document parsing]
  Worker --> LLM[Provider adapter: Gemini candidate]
  Worker --> DB
  Worker --> Storage
  Browser --> Progress[Authorized SSE / polling endpoint]
  Progress --> DB
```

## Application sections

| Screen | Main behavior |
| --- | --- |
| Login / account | Invite-only accounts, reset flow, session expiry; admin controls membership. |
| Dashboard | Assigned companies, outstanding reviews, recent jobs, failed ingestion, evidence freshness. |
| Company workspace | Overview, Sources/Catalog, Sales Map, Expenses Map, Sales Descriptions, Expenses Descriptions, History. |
| Admin console | Users/assignments, company CRUD/import, generation jobs, rule versions, review queue, global audit. |
| Operational lookup | Choose SELL or BUY; display compatible counterparties and exact applicable descriptions. |
| Invoice pre-flight | Seller, buyer search, amount/currency, 1–10 descriptions, evidence summary, assessment, allocation, review/export. |
| Network | Focused directed graph, risk/category filters, accessible searchable table. |

Use a restrained business dashboard with clear typography, compact readable tables, persistent company navigation, evidence drawers, and status labels with icons and text. Every list needs loading, empty, partial, stale, denied, and failure states. Avoid a giant unfiltered graph or decorative imagery in analytical screens. Responsive desktop-first layout; keyboard navigation, labeled fields, visible focus, and readable contrast.

## End-to-end flows

### Onboarding

Admin creates or previews imports → server validates scope and duplicates → saves company/profile revision → private source uploads → durable parse/crawl jobs → staged extracted offerings → admin resolves errors → normalized evidence is available for AI. Website context never overrides registered activities silently. A material profile change invalidates affected cached decisions.

### Mapping and descriptions

Admin reviews estimated work/cost → submits generation job → worker schedules every relevant directional pair in resumable batches → deterministic checks and model analysis write candidates → review policy accepts or queues candidates → atomic publication updates current pointers. Description generation similarly creates versioned libraries and pair-specific compatibility records. Old data remains visible until publication succeeds.

### Lookup

Authorize selected company → choose direction → query active, current, approved/review-cleared relationships → join explicit category and description compatibility → return minimal counterparty fields, exact description revision, rationale and freshness. Semantic similarity retrieves candidates; it does not by itself permit a pairing.

### Pre-flight

Authorize assigned seller and workspace buyer → validate 1–10 seller-owned sales descriptions → freeze input snapshots → run deterministic rules, history checks, map freshness check and model analysis → validate structured result and evidence citations → compute exact allocations in code → show result and gaps → optional human review → versioned report/export. Saving a new map is a separate authorized mutation tied to the assessment, never an incidental side effect of viewing it.

### Regeneration

Prepare request returns affected counts, locked counts, input-version hash and expiring confirmation token → first confirmation acknowledges replacement → second confirms exact scope/preserve-locks choice → server rechecks versions and permissions → stages generation → publication takes a scope lock, preserves locked records as chosen, writes revisions and audit entry atomically. If inputs changed, return conflict and repeat preparation.

## Implementation layout (to create)

```text
apps/web/                  Next.js UI
apps/api/                  NestJS HTTP/SSE endpoints
apps/worker/               ingestion, AI, exports, outbox dispatcher
packages/contracts/       shared request/result schemas and generated API types
packages/domain/          deterministic rules, currency allocation, access checks
packages/database/        SQL access and transaction repositories
supabase/migrations/      reviewed deployable schema and RLS migrations
tests/                    integration, AI evaluation, end-to-end and load fixtures
```

Deploy web, API and always-on worker as separate services. Hosting is undecided; evaluate worker lifetime, region proximity, observability and cost before selection. No deployment provider dependency is required by this design. Browser API calls use verified Supabase JWTs; privileged keys never enter the frontend.

## Reliability and operations

The database is the durable job ledger. Commit job + outbox message in one transaction, dispatch to BullMQ with stable job ID, and make every worker step idempotent. Persist per-item results before acknowledging work. Retry transient failures with bounded exponential backoff; quarantine permanent parse/schema errors. Support cancellation at safe checkpoints, worker leases, heartbeat expiry, requeue, and explicit partial completion. SSE reconnects from a monotonic event ID; polling is a fallback. Record redacted logs, correlation IDs, latency, job lag, token use and provider cost.
