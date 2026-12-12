# Proposed delivery and database design

Prepared December 12, 2026. Review draft; no application or cloud database is deployed.

## What the application will do

Administrators onboard companies, import catalogs, collect website evidence, assign staff, and generate relationship maps and invoice description libraries. Staff select an assigned company, discover suitable buyers or suppliers, and submit proposed invoices for assessment. Each result explains the supporting evidence, gaps, commercial rationale, and legal/accounting/banking concerns. Administrators review and lock decisions, with a preserved history.

The system supports internal decisions. An AI score cannot certify legal compliance, establish market price without evidence, or prove that a service was delivered. Results distinguish a model recommendation from a human approval. Unsupported conclusions go to review.

## Database recommendation: Supabase PostgreSQL

Companies, user assignments, seller/buyer relationships, description compatibility, invoice lines, and audit history are strongly related. PostgreSQL constraints and transactions fit this structure. Supabase adds managed PostgreSQL, authentication, private file storage, and pgvector support. JSONB retains variable extraction/model results without moving the core records into a document database.

MongoDB can support transactions, but its document model brings no clear advantage for this relationship-heavy workload. A separate graph database is unnecessary for the initial 1,000-company target: indexed directional edges and bounded graph queries are sufficient to start, subject to load testing.

## Schema in business terms

```mermaid
flowchart LR
  Users[Users and roles] --> Assignments[Company assignments]
  Assignments --> Companies[Companies and profile versions]
  Companies --> Evidence[Files, website evidence, catalogs]
  Companies --> Maps[Seller-to-buyer relationships]
  Maps --> Libraries[Compatible descriptions]
  Libraries --> Assessments[Invoice pre-flight assessments]
  History[Actual transaction history] --> Assessments
  Rules[Reviewed rules and pricing evidence] --> Assessments
  Assessments --> Decisions[Human review and exports]
  Audit[Audit and AI run history] -. records .-> Decisions
```

One directional relationship means “Seller A can supply Buyer B.” A's Sales Map and B's Expenses Map read the same record. The reverse direction is evaluated separately. Relationships and descriptions are versioned; regenerating does not erase the evidence behind an earlier assessment.

## Delivery proposal

| Target | Reviewable outcome |
| --- | --- |
| December 22 pilot | Authentication, administration, company assignments, ingestion, a small verified mapping set, description generation, and both wizards on a controlled dataset. Evidence gaps and limitations visible. |
| January 2 feature-complete target | Remaining PDF scope, including graph, delta mapping, locks/regeneration, circular-history checks, PDF/CSV reports and Contract/MSA draft export. |
| January 9 full delivery target | Scale testing, security and AI evaluation, stakeholder UAT, restore drill, production deployment and handover. |

The pilot/full-delivery split is the user's selected planning basis. It has not yet been accepted by Leo and differs from his original December 22 full-delivery deadline. No PDF feature is silently removed; the backlog maps every feature to a milestone.

## Inputs needed early

1. Initial operating jurisdictions and a designated legal/accounting reviewer with approved reference material.
2. A representative sample of company profiles/catalogs and permitted historical transactions, including coverage dates.
3. Pricing benchmarks or an agreed way to label allocations as estimates requiring review.
4. Supabase organization/project, hosting region, operating budget, and AI-provider data handling requirements.
5. Agreement on standard-user visibility of unassigned counterparties, map-saving authority, and the revised delivery dates.

## Scale and operating cost

At 1,000 companies there are 999,000 possible directional pairs. Adding one company to 1,000 existing companies introduces 2,000 directional evaluations. Two libraries of 1,000 descriptions per company would total 2 million descriptions. Run a representative pilot to measure model cost, job duration, storage, and error rates before authorizing full generation. Jobs need resumability, budgets, caching, and incremental processing from the start.

Technical reference: [database design](architecture/DATABASE.md), [API](api/API.md), and [delivery plan](planning/DELIVERY-PLAN.md).
