# Application foundation — December 12, 2026

Implemented locally; hosted Supabase setup and live acceptance checks are pending. This document describes the actual first release of the code, rather than the full planned product.

## What exists

- Next.js App Router and TypeScript application, branded “Interlink” (working name), with responsive custom CSS, accessible form labels, pending/error states and server-side validation.
- Supabase cookie-based login, logout, invitation acceptance and password recovery/update flows. Public signup is not provided. Auth email templates must be configured before testing invitations.
- Protected dashboard and company directory with search, status filters and 25-row pagination. Standard members see only assigned active companies.
- Admin company creation/editing, profile history, archive/restore and optimistic concurrency checks. Registered activities, registration identity, jurisdiction, address, contact and website/shop URLs are captured.
- Admin invitation, role, active-status and exact company-assignment controls. The last active administrator cannot be removed. Latest 50 audit events are shown.
- GitHub Actions for tests, type checking, production build and documentation links.

No company data has been added to a hosted database. `/preview` contains five explicitly labeled synthetic companies, supports no mutations, and returns 404 in production. `/setup` explains the disconnected state; it is not a working authenticated workspace.

## Runtime architecture

```mermaid
flowchart LR
  UI[Next.js pages and forms] --> SA[Server Actions: validate and verify session]
  SA --> AUTH[Supabase Auth]
  SA --> RPC[JWT-scoped public RPC functions]
  RPC --> DB[(Private app schema with RLS)]
  ADMIN[Server-only invitation delivery] --> AUTH
```

The foundation uses one Next.js application under `src/`; a separate NestJS service, worker, Redis, Storage ingestion and AI pipelines are future work. Custom CSS avoids an additional styling framework for this slice. Domain changes are transactional PostgreSQL commands. Ordinary requests use the signed-in user's JWT; the service role is restricted in application code to Auth invitation delivery and initial bootstrap.

## Database actually implemented

Apply only [the foundation migration](../../supabase/migrations/202612120001_foundation.sql) to a new development project. The separate [28-table design](../../db/design/schema.sql) remains a future-domain reference and must not be applied on top of it.

| Table | Implemented purpose |
| --- | --- |
| `app.workspaces` | Initial operating group; bootstrap creates exactly one. |
| `app.memberships` | Auth user FK, unique user membership, email, admin/user role, active flag and row version. One workspace per user for this slice. |
| `app.companies` | Registration identity, current profile JSON, row version and archival state. |
| `app.company_versions` | Immutable numbered profile snapshots, including archive/restore events. |
| `app.company_assignments` | Membership/company grants with composite workspace foreign keys. |
| `app.invitations` | Email/role invitation record, seven-day access-claim window and acceptance state. |
| `app.audit_events` | Transactional mutation history with actor and affected entity. |

Authenticated roles have SELECT policies but no direct table writes. The `app` schema is not exposed through the Data API. Public RPC functions use a fixed empty search path, derive the caller via `auth.uid()`, check active membership and enforce scope. Public/anonymous execution is revoked. `portal_bootstrap_admin` is executable only by `service_role` and refuses a second workspace bootstrap.

## Implemented API surface

These are Supabase RPCs called by server pages/actions, **not** the future `/api/v1` REST API. PostgREST authenticates their JWT. The browser receives rendered pages and Server Action responses.

| RPC | Access / behavior |
| --- | --- |
| `portal_context()` | Authenticated user; claim valid invitation using verified Auth email, then return active membership/workspace or null. |
| `portal_list_companies(p_search,p_status,p_page)` | Scoped company list, counts, 25 rows/page. |
| `portal_company(p_id)` | Scoped company and revision history or null. |
| `portal_save_company(p_profile,p_id,p_expected_version)` | Admin; validate, create/edit, version and audit atomically. |
| `portal_archive_company(p_id,p_expected_version,p_archive)` | Admin; archive/restore with revision and audit. |
| `portal_admin_data()` | Admin; member, assignment, invitation, company and audit data. |
| `portal_update_member(p_id,p_role,p_active,p_companies,p_expected_version)` | Admin; serialize workspace access changes, preserve last admin, replace assignments and audit. |
| `portal_create_invitation(p_email,p_role)` | Admin; create/renew pending access invitation before Auth email delivery. |
| `portal_bootstrap_admin(p_user_id,p_workspace_name)` | Service role only; single initial workspace/admin setup. |

The SQL migration is the exact parameter and return-shape contract. TypeScript view models are in [types.ts](../../src/lib/types.ts); generated Supabase database types remain a hosted-setup task. Stale company/member versions return a safe reload message. Duplicate registration is rejected. Company creation does not yet have a general idempotency key; imports and future REST commands must add it.

## Verification and remaining boundaries

Local checks: production build, TypeScript, five input-validation tests and nineteen database checks pass. Database tests apply the real migration to isolated PGlite with simulated Supabase roles and Auth claims. They cover assignment scope, cross-workspace denial, disabled users, anonymous requests, direct writes, admin-only commands, last-admin protection, invitation claims, company uniqueness, history and stale edits.

Browser checks: login/recovery toggle, missing-configuration messaging, protected admin redirect and company preview layout. Chrome reports a hydration warning caused by an injected `data-cjcrx` body attribute; the application does not produce that attribute. It has not been hidden with hydration suppression. Recheck in a clean browser during hosted acceptance.

The browser → live Auth → PostgREST → RLS → persisted database → UI chain is **not verified** yet because the cloud project is not provisioned. Live admin invitation, standard-user assignment, create/edit/archive, logout/recovery and revoked-access tests are required before calling the foundation ready for use. Storage, ingestion/import, AI, maps, invoice assessment, exports, production hosting and UAT are still unimplemented.
