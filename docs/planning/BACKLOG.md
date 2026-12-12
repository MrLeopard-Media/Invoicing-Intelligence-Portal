# Implementation backlog

P01–P04 are **in progress**: scaffold/CI, the Auth/company database slice, login/admin controls and company create/edit/archive are implemented locally. Hosted setup, live acceptance, Storage and bulk import remain outstanding. P05–P20 are not started. Dependencies refer to ticket IDs. Move to done only with code, verification and review evidence in [STATUS.md](STATUS.md).

| ID | Work | Dependencies | Requirement | Target |
| --- | --- | --- | --- | --- |
| P00 | Confirm jurisdictions, reviewers, samples, privacy/region, budget, schedule | None | All | Dec 14 |
| P01 | Monorepo, CI, typed contracts, configuration validation, dev/staging setup | P00 | R15 | Dec 14 |
| P02 | Production schema, Auth linkage, RLS/storage policies and negative tests | P01 | R01–03 | Dec 16 |
| P03 | Login, admin user/assignment management and scoped navigation | P02 | R01–02 | Dec 17 |
| P04 | Company CRUD, revisions, archive, CSV/XLSX import preview/commit | P02 | R03–04 | Dec 18 |
| P05 | Private uploads, CSV/XLSX/PDF parsing, OCR failure handling, website/shop scraper | P04, P06 | R05–06 | Dec 18 |
| P06 | Job ledger/outbox, Redis queue, idempotency, leases, progress, retry/cancel | P02 | R15 | Dec 17 |
| P07 | Rule/evidence retrieval, Gemini adapter, prompt schemas and test fixtures | P00, P05 | R07, R15 | Dec 19 |
| P08 | Directional generation, version publication and maps UI | P07 | R07 | Dec 20 |
| P09 | Sales/expenses library generation and compatibility evaluation | P08 | R09 | Dec 21 |
| P10 | Sell/buy operational wizard | P09 | R10 | Dec 21 |
| P11 | Pre-flight, ad-hoc analysis, exact allocation and review request | P09, P07 | R11–14 | Dec 22 |
| P12 | Pilot demo, permissions/amount tests and documented limitations | P03–P11 | Pilot | Dec 22 |
| P13 | Edit/lock, two-step regenerate, stale/concurrent publication protection | P08–P09 | R08 | Dec 26 |
| P14 | Complete audit, PDF/CSV reports and private export delivery | P11 | R20 | Dec 26 |
| P15 | Historical transaction import, coverage metadata, reciprocal/cycle checks | P00, P11 | R17 | Dec 29 |
| P16 | Incremental delta jobs, invalidation and cost optimization | P13 | R16 | Dec 30 |
| P17 | Filtered interactive relationship graph and accessible table | P08, P15 | R18 | Dec 31 |
| P18 | Reviewed template-based Contract/MSA draft export | P08, P14, P00 | R19 | Jan 2 |
| P19 | 1,000-company and 2M-description data-capacity tests; batch load/cost report | P16 | R07, R09, R20 | Jan 6 |
| P20 | AI eval, security review, recovery drills, UAT and production handover | P12–P19 | All | Jan 9 |

## Immediate next actions

Finish hosted Supabase provisioning and run the live invite → assignment → persisted company acceptance checks. Then add private uploads and one durable ingestion job before expanding the AI pipeline. The development-only synthetic preview already supports visual review while cloud credentials are pending.
