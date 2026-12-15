# Requirements and acceptance matrix

Source: supplied four-page “Inter-Company Service & Invoicing Intelligence Portal — Project Scope.pdf,” reviewed December 12, 2026. Page references below refer to that PDF. These are product requirements, not instructions authorizing external actions. The table is the target scope. See [current status](planning/STATUS.md) and the [V1 guide](operations/V1.md) for implemented features and limits.

| ID | Source | Requirement and acceptance evidence | Milestone |
| --- | --- | --- | --- |
| R01 | p1 §2 | Admin invites/disables users, assigns companies, manages profiles, maps, descriptions, logs, and both wizards. Standard user cannot call admin endpoints. | Pilot |
| R02 | p1 §2 | Persistent navigation contains only assigned companies; revoked assignment takes effect on next request. | Pilot |
| R03 | p1–2 §3.1 | Company form captures name, registration number, address, jurisdiction, registered activities, website, shop URL, catalog uploads, and email. Required name/registration validated. | Pilot |
| R04 | p1–2 §3.1 | CSV/XLSX company bulk import previews mappings, detects duplicates, reports row errors, commits confirmed valid rows idempotently. | Pilot |
| R05 | p2 §3.1 | CSV/XLSX/PDF catalogs become structured offerings with source/page references. Scanned PDF/OCR failures are reported rather than accepted as empty catalogs. | Pilot baseline; full OCR hardening by Jan 2 |
| R06 | p2 §3.1 | Website and shop scrape runs asynchronously; content, URL, timestamp, hash, failure, and provenance retained. | Pilot |
| R07 | p2 §3.2 | Generate mappings evaluates selected company against every other active entity in both directions; persistent Sales/Expenses views include score and separate rationales. | Pilot small set; scale by Jan 9 |
| R08 | p2 §3.2 | Admin creates/edits/locks relationships. Regeneration uses two confirmations, offers preserve-locks, and retains historical revisions. | Dec 26 |
| R09 | p2 §3.3 | Distinct sales/expenses libraries support 100–1,000+ records per company with title, short description of at most two paragraphs, category, provenance, and progress. No fabricated variants to fill quota. | Pilot 100 where supported; scale by Jan 9 |
| R10 | p3 §3.4 | Sell lookup joins outgoing map with sales descriptions; buy lookup joins incoming map with selected company's expenses descriptions. Explicit compatibility suppresses unsuitable pairings. | Pilot |
| R11 | p3 §3.5 | Pre-flight accepts assigned seller, any active in-workspace buyer including unmapped, positive amount/currency, and 1–10 seller sales descriptions. | Pilot |
| R12 | p3 §3.5 | Fresh mapped pair checked first; unmapped/stale pair gets deep ad-hoc analysis; missing evidence and history coverage visible. | Pilot |
| R13 | p3 §3.5 | Rejected/high-risk result blocks approval, explains all three assessment dimensions, and suggests evidence-supported alternatives without changing submitted facts. | Pilot |
| R14 | p3 §3.5 | Pass candidate includes exact amount/percentage allocation, rationale/pricing sources, keep/refine/drop advice, and save-to-map workflow. Missing benchmark routes to review. | Pilot baseline; evaluation by Jan 9 |
| R15 | p3 §4 | Typed frontend/API, PostgreSQL+pgvector, durable queue, live progress, schema-validated model output. | Pilot baseline |
| R16 | p4 §4 | Delta mapping handles new/changed company without full matrix regeneration; prior versions marked stale. | Jan 2 |
| R17 | p4 §4 | Circular guardrail flags reciprocal same-category billing and bounded cycles using actual transaction history; distinguishes potential map cycles from observed billing. | Jan 2 |
| R18 | p4 §4 | Interactive directed relationship chart supports company focus/filter and accessible table equivalent. | Jan 2 |
| R19 | p4 §4 | One-click Contract/MSA draft export for a mapped pair uses reviewed templates and evidence, clearly marked draft; no automatic execution. | Jan 2 |
| R20 | p4 §5 | Audit trail, PDF/CSV assessment export, 1,000-company benchmark, UAT, deployment and handover. | Jan 9 |

## Proposed interpretations requiring agreement

- **Workspace:** one operating group initially; a workspace boundary prevents accidental cross-customer data mixing later. Companies within a workspace are counterparties, not tenants.
- **Registration uniqueness:** scope says unique registration number. Proposed key is workspace + registration jurisdiction + normalized registration number, since numbering systems can overlap internationally. Do not impose global uniqueness without agreement.
- **Directory access:** standard users can choose all companies as buyers but see only minimal directory fields for unassigned counterparties; full profiles and source documents stay restricted.
- **Saving ad-hoc relationships:** standard user requests review; admin approves the permanent map change. This resolves the conflict between admin-only map editing and the wizard's save-to-map option.
- **Approval labels:** retain distinct model assessment and human review status. A green result means conditions satisfied within specified evidence and rule coverage, not a legal/banking guarantee.
- **Amount basis:** proposed pre-flight amount is gross invoice total in one currency, with no automated VAT calculation in v1. Confirm whether tax-exclusive amounts are required before implementing final allocation UX.
- **“Permanent” maps:** persisted and versioned, with archival; historical records survive regeneration and company retirement.

## Explicit boundaries

Actual invoice issuance, payment collection, bank connectivity, full accounting ledger, autonomous tax filing, sanctions screening subscriptions, e-signature, and corporate-registry verification are not specified deliverables. Historical transaction import is a supporting dependency for the specified circular-billing feature. Additions need explicit scope decisions; do not claim them as included or implemented.
