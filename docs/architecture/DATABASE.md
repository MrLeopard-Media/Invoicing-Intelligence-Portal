# Database design

Status: full-domain review draft. [schema.sql](../../db/design/schema.sql) defines the 28-table target and must not be deployed directly. A separate seven-table [foundation migration](../../supabase/migrations/202612120001_foundation.sql) now implements Auth-linked membership, companies, versions, assignments, invitations and audit with RLS/RPCs. See the [implemented data dictionary](../operations/FOUNDATION.md). Later migrations will extend that foundation; differences in current profile storage and invitation tracking are intentional.

## Why Supabase rather than MongoDB

PostgreSQL supplies foreign keys, constraints, transactional publication and relational querying; JSONB stores variable evidence payloads. Supabase bundles managed PostgreSQL with Auth and Storage, and supports pgvector. MongoDB supports multi-document transactions, but this domain benefits from relational integrity across assignments, directional links, revisions and invoice items.

References checked December 12, 2026: [Supabase database](https://supabase.com/docs/guides/database/overview), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [pgvector](https://supabase.com/docs/guides/database/extensions/pgvector), [Storage access](https://supabase.com/docs/guides/storage/security/access-control), [MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/). This is an architectural recommendation, not a measured cost comparison.

## Entity relationships

```mermaid
erDiagram
  workspaces ||--o{ memberships : has
  workspaces ||--o{ companies : contains
  memberships ||--o{ company_assignments : grants
  companies ||--o{ company_assignments : assigned
  companies ||--o{ company_versions : versions
  companies ||--o{ sources : documents
  sources ||--o{ evidence_chunks : extracts
  companies ||--o{ offerings : catalogs
  companies ||--o{ relationships : seller_or_buyer
  relationships ||--o{ relationship_versions : revisions
  companies ||--o{ descriptions : owns
  descriptions ||--o{ description_versions : revisions
  relationship_versions ||--o{ description_compatibilities : permits
  description_versions ||--o{ description_compatibilities : matches
  companies ||--o{ assessments : seller_or_buyer
  assessments ||--|{ assessment_items : includes
  assessments ||--o{ assessment_results : evaluated
  assessments ||--o{ review_decisions : reviewed
  companies ||--o{ transactions : seller_or_buyer
  jobs ||--o{ job_items : splits
  jobs ||--o{ ai_runs : invokes
  assessments ||--o{ exports : produces
```

## Data dictionary

All domain rows carry `workspace_id`; cross-entity foreign keys include that boundary. UUIDs are identifiers, not access controls. Timestamps are UTC `timestamptz`; the UI formats local time. Historical records are archived or superseded, not overwritten.

| Table | Purpose and important fields |
| --- | --- |
| `workspaces` | Operating group, name, creation date. Single initial workspace. |
| `memberships` | Auth user ID, role `admin/user`, active flag. Production adds FK to `auth.users`; no passwords here. |
| `companies` | Stable entity, registration identity, name, jurisdiction, current version, archived flag. |
| `company_assignments` | Membership/company access grant with assigning actor and timestamp. |
| `company_versions` | Immutable address, activities, contact, website/shop and profile snapshot per version. |
| `sources` | Company-owned upload/crawl artifact, private object key or public URL, content hash, status, capture date and metadata. |
| `evidence_chunks` | Extracted text with page/section locator, source reference and content hash. Separate embedding migration adds vector/model/dimension. |
| `service_categories` | Controlled workspace taxonomy used for matching and reciprocal-service checks. |
| `offerings` | Structured company catalog item, category, source, title and details. |
| `relationships` | Unique ordered seller/buyer pair, current revision pointer, lock, row version, archival state. Reverse pair is independent. |
| `relationship_versions` | Versioned decision, confidence, legal/accounting/banking rationales, evidence references, input hash, profile/rule/model versions and expiry. |
| `descriptions` | Company + sales/expenses direction, stable identity, lock, current revision, archival state. |
| `description_versions` | Title, up to two paragraphs, category, evidence refs, status, input hash and revision number. |
| `description_compatibilities` | Explicit relationship revision + description revision + category-based compatibility decision and rationale. |
| `rulesets` | Versioned reviewed policy content, jurisdiction, effective dates, reviewer and supporting sources. No rules invented from model confidence. |
| `pricing_benchmarks` | Category, jurisdiction, currency, unit, lower/upper amount, source, validity and reviewed provenance. |
| `assessments` | Seller/buyer, currency, gross amount in minor units, state, creator, input snapshot/hash and request idempotency key. |
| `assessment_items` | 1–10 ordered, distinct seller description revisions, frozen wording, optional service quantity/unit. |
| `assessment_results` | Immutable run output, tri-state recommendation, structured dimension results, limitations, integer allocations, model/rule/input versions. |
| `review_decisions` | Assessment, actor, approve/reject/request-info, reason and exact result version being reviewed. Append only. |
| `transactions` | Imported actual invoiced activity, seller/buyer, amount/currency, category, date, source system/reference and status. Separate from proposals. |
| `history_coverage` | Company/source-system coverage dates and completeness; absence of rows cannot prove absence of circular billing. |
| `jobs`, `job_items` | Durable batch state, requester, type, counters, budget, idempotency keys, leases, attempts, errors and item checkpoints. |
| `outbox_events` | Transactional dispatch records with stable ID, job reference and delivery state. |
| `ai_runs` | Provider/model/prompt/schema versions, input hash, source references, output, token counts, cost and errors. |
| `audit_events` | Actor, action, entity, minimal before/after change, request correlation and timestamp. Append-only access contract. |
| `exports` | Assessment report or relationship Contract/MSA draft, revision snapshot, private object key and expiry. |

## Core integrity rules

1. A seller cannot equal a buyer. A relationship is unique by workspace/seller/buyer. Both perspectives query this same edge.
2. Workspace-qualified foreign keys prevent linking another workspace's company, category, description or assessment.
3. Company registration keys are normalized consistently by the API; the draft uses case/space normalization for uniqueness.
4. Money uses positive integer minor units (`bigint`) with currency metadata (0/2/3 decimal places etc.). API JSON transmits large amounts as strings. Never allocate with binary floating point. Allocation sum equals input total; percentages use basis points summing to 10,000.
5. Revision numbers and composite foreign keys bind current pointers to their own parent; previous revisions remain readable for historical results.
6. Confidence is 0–1 and is not treated as a calibrated probability until evaluated. Rejected/unknown results cannot auto-approve an invoice.
7. SQL enforces row-level constraints; transaction-level service functions must enforce 1–10 items, sales ownership, immutable published revisions, allowed transitions, lock semantics, percentage totals, budget limits, and freshness. These are not all implemented in the draft.
8. Category matching is necessary but insufficient: pair-specific compatibility also records evidence and rationale. Never generate a Cartesian product of every relationship and every description.

## Versioning and invalidation

Hash normalized company profile revision, selected evidence hashes, category version, rule version, prompt/model version and relevant history watermark. Any material change makes related mappings, compatibility rows and assessments stale. Locked rows remain preserved but can still be stale; locking does not certify correctness. Use optimistic `row_version` checks and transaction locks at publication. Ad-hoc map saving publishes a new relationship revision referencing the original assessment result.

## Scale and indexes

At 1,000 entities, all ordered pairs total 999,000; selected-company processing considers 1,998 directions. A new company against 1,000 existing entities adds 2,000. Material changes affect only adjacent pairs. Every pair receives a tracked disposition; a deterministic rejection/insufficient-evidence result may avoid an LLM call, but retrieval must not silently exclude pairs from the scope.

Indexes begin with workspace and common filters: seller/buyer relationships, company+direction descriptions, company sources, transaction seller/buyer/category/date, job status, audit time. Use cursor pagination. Render bounded graph neighborhoods. Estimate 2 million description records at 1,000 companies × 2 directions × 1,000 each; benchmark storage and vector-index overhead separately.

Pin embedding model and dimensions before adding `vector(n)` and HNSW indexes in a reviewed Supabase migration. Store model/dimension/content hash together and re-embed on model change. Choose index/search settings from recall and latency tests; do not store mixed-dimension embeddings in one indexed column.

## Deliberate draft boundaries

The SQL enables RLS on every table, revokes public schema access, and defines no permissive policies. It is a deny-by-default review baseline, not a usable application. Supabase roles, Auth FKs, restricted views/functions, Storage policies, worker grants, immutable/audit triggers, vector indexes and transactional command functions must be implemented and tested before deployment. A successful local schema smoke test does not validate hosted Supabase security.
