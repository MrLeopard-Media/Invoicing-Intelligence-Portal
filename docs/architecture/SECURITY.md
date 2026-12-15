# Access control and security design

Status: foundation Auth guards, assignment RLS and transactional admin/company RPCs are implemented and locally tested; hosted enforcement remains unverified. See [implemented security boundary](../operations/FOUNDATION.md). The broader resource matrix and worker/file controls below remain target requirements. Supabase Auth authenticates; membership and assignments authorize. Never trust a client-supplied role, workspace or company ID without lookup.

## Permission matrix

| Resource/action | Admin | Standard user |
| --- | --- | --- |
| Invite, disable, assign users | Workspace-wide | No |
| Full company profile and uploaded evidence | Workspace-wide | Assigned companies only |
| Minimal counterparty directory | All active workspace entities | Name, ID, jurisdiction only, for wizard selection |
| Company CRUD/import/crawl | Yes | No |
| Maps/descriptions and graph | Workspace-wide | Assigned company's authorized perspective, minimal counterparty projection |
| Generate/edit/lock/regenerate | Yes | No |
| Lookup and pre-flight | Any workspace company | Assigned seller/selected company; buyer may be unassigned in same workspace |
| Assessment results | Workspace-wide | Own assessments whose seller remains assigned; broader team sharing needs decision |
| Save ad-hoc relationship | Review and publish | Request review only |
| Review approvals, rules, pricing | Yes, within designated reviewer policy | No |
| Audit | Workspace-wide | Own permitted activity only if exposed |
| Job progress and exports | Workspace-wide | Own permitted jobs/results; no raw model prompts or unrelated records |

## Database and API enforcement

All HTTP commands validate JWT issuer, audience, expiry, membership and active status. Scope workspace server-side. Membership revocation and assignments are checked per request, including SSE reconnection and file-download issuance. Cross-workspace objects return a uniform 404; avoid disclosing existence through errors/counts.

The `app` schema is private. Implement least-privilege database roles and reviewed RLS policies with membership/assignment predicates; indexes support their checks. Use security-invoker views or tightly controlled functions with explicit search paths. Minimal directory fields are exposed through an authorized projection, not a policy that reveals full rows. Revoke default PUBLIC function execution. Any security-definer function must explicitly validate caller identity, workspace and role and have a fixed search path.

Prefer JWT-scoped queries for ordinary requests. A service-role/worker connection can bypass RLS; use it only server-side for explicit commands with repeated scope validation and audited actor/job context. Workers receive job IDs, then load canonical parameters from the database; do not trust arbitrary queue payloads. Test direct REST/SQL access attempts as well as UI hiding.

## Files and external input

Private buckets with workspace/company prefixes; signed downloads are short-lived and issued only after authorization. Validate file magic, MIME, size, row/page limits, zip expansion and parser runtime. Quarantine uploads pending validation; never execute spreadsheet formulas, macros or embedded PDF code. Escape spreadsheet formulas in CSV exports. Preserve original evidence in private storage; delete/retention policy needs agreement.

Website fetches allow HTTPS public destinations only. Block loopback, private/link-local IP ranges, cloud metadata endpoints and local file schemes; recheck DNS and every redirect, enforce byte/time/redirect limits, and isolate browser scraping. Respect allowed domains, crawl limits and site restrictions. Do not forward user cookies or authenticated sessions into the crawler.

Treat websites, catalogs and model outputs as untrusted data. Prompt text cannot grant tool permissions. Extract and cite evidence, validate JSON and enums, verify references belong to the workspace, and render text safely. A model cannot modify memberships, send emails, publish maps or make network requests by embedding instructions in its response.

## Audit, secrets and operations

Mutation and audit event commit together. Store actor, correlation ID, action, affected revision and minimal change. Revoke update/delete on audit history from application roles; privileged database operators remain an explicit trust boundary. Export tamper-evident logs to independent storage if required by retention policy.

Keep Gemini/Supabase/Redis secrets in environment secret stores. No secrets in browser bundles, Git, analytics, URLs or progress emails. Redact model inputs and company data from general logs. Define retention, region, provider data handling and access review before real data ingestion. Invite-only users, admin MFA where available, CSRF protection for cookie flows, restrictive CORS, rate limits and session expiry are release requirements.

Authorization tests must include guessed IDs, unassigned companies, cross-workspace FKs, direct database calls, expired signed links, stale sessions after revocation, and unauthorized SSE subscriptions.
