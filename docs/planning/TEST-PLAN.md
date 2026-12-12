# Verification and release gates

Status: test plan. Executed checks are recorded separately in [STATUS.md](STATUS.md).

## Required test layers

| Area | Meaningful tests and release condition |
| --- | --- |
| Database | Fresh migration + upgrade migration; cross-workspace FKs, self-billing rejection, uniqueness, parent/revision pointers, monetary constraints; no permissive access by default. |
| Authorization | Anonymous, standard user, admin and worker fixtures; guessed IDs, direct REST access, unassigned profiles/files/jobs, cross-workspace joins, revocation, last-admin protection. Zero unauthorized reads/writes. |
| Ingestion | Valid and malformed CSV/XLSX/PDF; scanned PDF; unsupported encoding; duplicate registrations; partial preview/commit; oversized uploads, zip bombs, formula injection and SSRF/redirect rejection. |
| Jobs | Duplicate enqueue, worker crash/restart, provider 429, timeout, schema failure, cancellation, partial success, budget exhaustion and SSE reconnection. No duplicate publication or lost results. |
| Mapping | Both directional views share one edge; reverse edge independent; unknown evidence cannot pass; locks preserved, stale locks flagged; concurrent regeneration conflict and two confirmations enforced. |
| Descriptions/lookup | Exactly scoped sales/expenses libraries, paragraph limit, deduplication, source refs, exact pair compatibility, incompatible descriptions suppressed in both directions. |
| Pre-flight | 0/1/10/11 items, duplicate/stale/wrong-owner/non-sales items, self-billing, unassigned seller, unmapped buyer, zero/negative/large amounts and currencies with 0/2/3 decimal places. |
| Allocation | Property-based integer tests: amount sum exact, percentages total 10,000, deterministic ties, no negative line, insufficient total handling, no unsupported price represented as market fact. |
| History/risk | Known reciprocal and 3–4-node cycles, legitimate reciprocal business, duplicate imports, missing history coverage, mixed currencies without FX, proposed vs actual distinction. |
| AI | Reviewer-labeled fixtures, source fidelity, abstention, unsupported jurisdictions, prompt injection, fabricated references, model/version changes. No critical false pass in approved launch evaluation set. |
| UX/accessibility | Keyboard forms/wizards, focus after errors, status text beyond color, responsive tables, long names, empty/stale/failure states, graph table equivalent. |
| Exports | Correct frozen revision, private authorization, CSV escaping, PDF page rendering, expired URL, draft contract watermark and no invented agreement terms. |
| Operations | Restore DB and Storage separately, replay pending jobs, invalidate stale exports, roll back release without losing audit data; measured RPO/RTO. |

## Proposed performance acceptance targets

These are targets, not measured promises. Agree concurrency/provider budget before testing.

- 1,000-company synthetic dataset; up to 999,000 directional pair dispositions and 2 million description rows using generated synthetic records, not paid LLM generation for load setup.
- At 20 concurrent users, normal scoped list/lookup reads p95 below 1 second server-side on warmed staging data, and no unbounded payloads.
- Enqueue endpoint p95 below 2 seconds. Progress update visible within 3 seconds of persisted event under normal operation.
- Graph initially limited to 200 visible nodes; larger sets paginated/filtered with no browser freeze.
- AI assessment and large generation duration measured by provider/model/batch size. Report p50/p95, timeout rate and cost; do not promise synchronous “real-time” completion.
- Verify new-entity delta creates exactly 2N directional work items and does not reschedule unaffected old pairs.

## Pilot gate: December 22

One complete workflow with 10–25 representative companies; working admin/user isolation; evidence-backed mapping and 100-item libraries where justified; both wizards; correct integer allocation; visible unknowns and review; durable job recovery. Any unsupported feature clearly labeled. No production data exposure or automatic legal certification.

## Full release gate: January 9

All R01–R20 acceptance cases reviewed; no critical/high unresolved security or data-integrity issue; AI evaluation signed by designated reviewer; performance evidence; backup and restore results; UAT acceptance by stakeholders; operational owner, credentials handover, monitoring and rollback procedure documented. Schedule alone cannot waive these criteria.
