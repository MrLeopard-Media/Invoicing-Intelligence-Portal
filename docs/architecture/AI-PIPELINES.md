# AI processing, evidence and deterministic checks

Status: proposed. Gemini is the first provider candidate because the user has access. Do not commit or request API keys in documentation. Evaluate the currently available structured-output model against fixtures before pinning a model/version. Keep provider, prompt and output-schema versions on every run. [Gemini structured output documentation](https://ai.google.dev/gemini-api/docs/structured-output) was checked December 12, 2026; schema compliance does not establish factual accuracy.

## Pipeline contracts

| Pipeline | Inputs | Validated output |
| --- | --- | --- |
| Profile/catalog extraction | Profile, permitted crawl content, uploads | Offerings, categories, source locators, contradictions and missing fields |
| Directional mapping | Seller/buyer versioned profiles, offerings, reviewed rules, history coverage | Recommend/reject/needs-review, confidence, separate commercial/legal/accounting/banking explanations, evidence refs and expiry |
| Description generation | Company direction, evidence-backed offerings/needs, maps and taxonomy | Title, max two paragraphs, category, deliverables, assumptions and evidence refs |
| Pair compatibility | Relationship revision + description revision + buyer need | Compatible/incompatible/needs-review, reason and sources |
| Pre-flight | Frozen input, current map, evidence, rule set, pricing and historical transactions | Risk findings, recommendation, per-item keep/refine/drop, suggested allocation weights, alternatives and limitations |
| Contract/MSA draft | Approved relationship, selected deliverables and reviewed template | Draft document fields with unknown terms marked for review; no signature or legal execution |

Every factual assertion must trace to a stored source or be labeled an assumption. Source references must resolve within the assessment's workspace and snapshot. Missing jurisdiction coverage, unclear activities, provider failure or unsupported price leads to `needs_review`, never automatic approval.

## Assessment sequence

1. Check access, active entities, seller != buyer, amount/currency validity, 1–10 unique seller-owned published sales descriptions.
2. Capture company, description, map and evidence versions. Check map direction, freshness, category compatibility and profile contradictions.
3. Inspect actual transaction history and coverage. A historical gap is a gap, not proof of safety. A reciprocal map is only a potential route, not observed billing.
4. Apply versioned deterministic rules with supporting references. Model analysis explains ambiguous commercial facts; it does not invent jurisdiction-specific rules.
5. Evaluate pricing evidence by category, unit, jurisdiction, currency and date. Without a valid benchmark, label proposed allocations illustrative and require review.
6. Validate model JSON, allowed decisions, source references, score range and output length. Retry a bounded number of recoverable schema failures; then retain failure for review.
7. Compute exact allocations in code. Persist immutable result and attach currentness metadata. Require designated human review for unresolved/high-risk conditions and any legal conclusion requiring professional judgment.

### Allocation algorithm

Normalize validated positive weights; calculate each share using integer/rational arithmetic on total minor units; floor each allocation; distribute remaining minor units by largest remainder with deterministic item-order tie-breaks. Calculate basis points separately with the same method so percentages total 10,000. Values may be rounded differently from displayed percentages; explain rounding. If total minor units is smaller than number of retained positive lines, require fewer lines or a changed total. Dropped lines receive no allocation and require resubmission if removal changes the request. Do not split invoices to evade reporting or bank controls; this feature allocates one invoice's genuine deliverables.

## Circular-billing checks

Use imported issued/paid transaction edges, not draft assessments, for historical findings. Normalize service category and time window; check reciprocal same-category billing and short directed cycles (initial maximum path length four; configurable and reviewed). Record transaction IDs, dates, amounts, currencies, category similarity and rule thresholds. Reciprocal business can be legitimate; raise evidence-backed flags for review instead of declaring fraud. FX comparison requires a dated source; otherwise report separate currencies without a fabricated conversion.

## Generation at scale

Preview workload and cost before generation. Create one durable item per directional pair/batch; stable key includes workspace + type + input hash + version. Evaluate all pairs; use deterministic gates to avoid unnecessary model calls while recording excluded reasons. Batch descriptions, deduplicate exact and semantic near-duplicates, and publish only supported useful entries. If evidence supports fewer than the requested count, report the shortfall. Do not manufacture fictitious goods, services or legal cover to meet 1,000 entries.

Use bounded concurrency, provider rate-limit backoff, retry ceilings, token budgets and cancellation. Track succeeded, failed, skipped, awaiting-review and total separately; progress 100% means processing finished, not all items approved. Staged results become active only after version checks and atomic publication. Locks preserve manual decisions; stale locks still require review.

## Evaluation before launch

Build a reviewer-labeled set of 30–50 cases spanning plausible/incompatible pairs, unmapped buyers, missing sources, unsupported jurisdictions, contradictory activities, reciprocal/circular transactions, huge amounts, prompt injection and malformed provider output. Track false passes as the primary risk, source fidelity, abstention quality, allocation correctness, latency and cost. Do not choose thresholds solely from model self-reported confidence.

## Gemini and Envato usage

Gemini may support extraction, structured recommendations and categorization after provider/data-handling review. Image generation is optional for presentation/empty-state art and has no role in creating evidence. Envato assets can supply suitable icons or illustrative UI assets only when useful; record the item URL, license certificate, project registration and attribution obligations. No assets or paid AI calls have been used in this planning phase. Prioritize readable workflows over stock imagery.
