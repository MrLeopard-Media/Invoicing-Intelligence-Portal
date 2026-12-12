# Project status

Updated December 12, 2026 (Asia/Dhaka). Target: December 22 pilot / January 9 full delivery; Leo’s acceptance of the revised split remains pending.

## Completed

The initial requirements, architecture, 28-table design, API plan, delivery backlog and recurring update procedure are recorded. The user committed that planning baseline (`b0eadc8`). Implementation is now on local branch `codex/supabase-foundation`; implementation changes have not been committed or pushed.

- Next.js / TypeScript project, dependency lockfile, environment template and GitHub CI.
- Supabase SSR authentication and invitation/recovery flows, protected navigation, dashboard and missing-configuration handling.
- Admin member roles, disabling, company assignments, invitations and recent audit history.
- Company creation, editing, search/pagination, profile revisions, archive/restore and stale-edit protection.
- Seven-table deployable foundation migration with Auth linkage, RLS, transactional RPCs and one-time administrator bootstrap.
- [Implementation and API documentation](../operations/FOUNDATION.md), [Supabase runbook](../operations/SUPABASE.md), synthetic development-only UI preview.

## Verification

- `npm test`: 5 validation checks passed.
- `npm run test:database`: 19 checks passed against the foundation migration in isolated PGlite with simulated Auth roles/claims.
- `npm run typecheck` and `npm run build`: passed.
- Browser: company-directory sample and login layouts inspected; recovery toggle and unconfigured protected-page redirect verified.
- Earlier design-only SQL test: 14 checks passed for the separate 28-table review artifact.
- Documentation links: 39 local links across 16 Markdown files passed.

Chrome injected a `data-cjcrx` body attribute and produced a hydration warning. No application code emits that attribute. Clean-browser verification is still required. No hosted Supabase Auth/PostgREST/Storage integration or complete live user journey has been tested yet.

## Cloud setup blocker

Supabase is signed in. A new project form is prepared in **SkySaikat’s Org**, Free plan, named `invoicing-intelligence-portal-dev`, region Europe. Data API is enabled, automatic grants are disabled, and automatic RLS is enabled. The project has not been created: a new database password must be entered and submitted by the user under the browser credential handoff rule. No existing unrelated project has been modified.

After project creation: apply the reviewed migration, configure Auth/email templates and local environment, invite the first administrator, and perform live admin/standard-user acceptance tests. No credentials are in Git.

## Communication

A progress reply was sent through Apple Mail from WebDev to Leo in the existing project thread, verified in Sent at **21:56 on December 12**. It described completed planning, Supabase setup in progress, the upcoming foundation work and the proposed pilot/full-delivery split. No claim of deployed functionality was made. The local ignored receipt is recorded for duplicate prevention.

The every-48-hour Codex progress automation remains active. It reads repository evidence before replying; it does not implement the application between scheduled updates and requires the local app/device/mail access to be available.

## Remaining implementation

Hosted deployment and live verification; private Storage; CSV/XLSX imports; document/website ingestion; job queue; Gemini integration; mappings/descriptions; invoice wizards; transaction history; graph; exports/MSA; load tests; production recovery and UAT. No Gemini key or Envato assets were used. P01–P04 are in progress, not fully complete: cloud setup, Storage policies and imports remain outstanding.
