# Decisions, assumptions and open questions

Updated December 12, 2026. “Proposed” is not stakeholder approval.

| ID | Decision | State | Why / owner |
| --- | --- | --- | --- |
| D01 | Supabase PostgreSQL, Auth, Storage, pgvector | User selected | User explicitly authorized Supabase implementation. |
| D02 | Next.js + Supabase RPCs initially; separate API/worker and Redis later | Foundation implemented locally | Reduce first-slice operational overhead; retain explicit async worker boundary for AI. |
| D03 | Store a single ordered edge for Sales/Expenses views | Proposed | Avoid contradictory duplicate maps. |
| D04 | Revisioned results; manual locks preserve but do not certify currentness | Proposed | Historical assessments must remain reproducible. |
| D05 | Pilot Dec 22; full delivery Jan 9 | User selected | Stakeholder acceptance of change from Leo's Dec 22 full deadline still pending. |
| D06 | Recurring email to Leo every 48h after repo inspection | User authorized, scheduled | Send from WebDev in existing thread; no extra recipients. |
| D07 | Gemini through provider adapter | Candidate | Existing access; select model by evaluation, structured output and data policy. |
| D08 | AI recommendation distinct from human approval | Proposed | Confidence alone is not a legal/accounting/banking determination. |

## Open decisions

| ID | Needed input | Default for planning | Decision needed by |
| --- | --- | --- | --- |
| Q01 | Supabase organization/project and region | New Free development project form prepared in SkySaikat’s Org, Europe; password and creation pending | Dec 14 |
| Q02 | Initial jurisdictions, authoritative rules and designated reviewer | Unsupported rules require review | Dec 14 |
| Q03 | Sample company/catalog and transaction history; retention | Synthetic data first; history gaps visible | Dec 14 |
| Q04 | AI/crawl/hosting monthly and per-job budget | No paid resources or model calls provisioned in planning | Dec 14 |
| Q05 | Access to unassigned counterparties | Minimal directory only; full profile restricted | Dec 15 |
| Q06 | Standard-user map save and assessment sharing | Request admin review; own results only | Dec 15 |
| Q07 | Amount basis, currencies, benchmark sources, FX and tax treatment | Gross total, one currency, no tax calculation; unsupported price -> review | Dec 16 |
| Q08 | Registration uniqueness and normalization | Jurisdiction + normalized registration in workspace | Dec 15 |
| Q09 | Contract/MSA template, governing law and reviewer | Draft-only export with explicit missing terms | Dec 24 |
| Q10 | Backup recovery objectives and audit retention | Provisional RPO 24h, RTO 4h; confirm paid backup needs | Before production |

## Principal risks

Deadline mismatch is immediate: the user-selected pilot/full release split needs Leo's agreement. Other significant risks are missing jurisdiction rules and history, AI false passes, generation cost at quadratic pair counts, poor PDF extraction, source staleness, model rate limits, and accidental counterparty data leakage. Mitigations are explicit review states, preserved evidence, budgeted durable batches, negative permission tests, synthetic load tests and measured pilot acceptance.
