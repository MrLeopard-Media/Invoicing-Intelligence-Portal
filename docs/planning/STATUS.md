# Project status

Updated December 14, 2026 (Asia/Dhaka). The proposed December 22 pilot and January 9 full delivery still need confirmation in the project thread.

## Completed

The initial requirements, architecture, 28-table design, API plan, delivery backlog and recurring update procedure are recorded in `b0eadc8`. On December 14, the local and remote `codex/supabase-foundation` branches both pointed to the December 13 implementation commit `29dc7d0`. The working tree was clean before this status update. Deployment remains unverified.

- Next.js / TypeScript project, dependency lockfile, environment template and GitHub CI.
- Supabase SSR authentication and invitation/recovery flows, protected navigation, dashboard and missing-configuration handling.
- Admin member roles, disabling, company assignments, invitations and recent audit history.
- Company creation, editing, search/pagination, profile revisions, archive/restore and stale-edit protection.
- Seven-table deployable foundation migration with Auth linkage, RLS, transactional RPCs and one-time administrator bootstrap.
- [Implementation and API documentation](../operations/FOUNDATION.md), [Supabase runbook](../operations/SUPABASE.md), synthetic development-only UI preview.

## Verification

- On December 14, all 5 validation tests and 19 database checks passed again using `npm test` and `npm run test:database`. The database checks use isolated PGlite with simulated Auth roles and claims.
- `npm run typecheck` and `npm run build`: passed.
- Browser: company-directory sample and login layouts inspected; recovery toggle and unconfigured protected-page redirect verified.
- Earlier design-only SQL test: 14 checks passed for the separate 28-table review artifact.
- Documentation links: 39 local links across 16 Markdown files passed.

Chrome injected a `data-cjcrx` body attribute and produced a hydration warning. No application code emits that attribute. Clean-browser verification is still required. No hosted Supabase Auth/PostgREST/Storage integration or complete live user journey has been tested yet.

## Cloud setup blocker

On December 12, the development project form for `invoicing-intelligence-portal-dev` in **SkySaikat’s Org** was left with the owner for database password entry and submission. The selected options were Free plan, Europe, Data API enabled, automatic grants disabled and automatic RLS enabled. On December 14, this checkout had no local environment file or linked Supabase project reference. Hosted provisioning could not be verified. The remaining integration and acceptance work puts the proposed December 22 pilot at risk.

After project creation: apply the reviewed migration, configure Auth/email templates and local environment, invite the first administrator, and perform live admin/standard-user acceptance tests. No credentials are in Git.

## Communication

The December 14 scheduled run did not send an email. Neither Roundcube nor Apple Mail was accessible to the run, so the latest replies and Sent folder could not be checked. Review both before sending a catch-up reply. December 12 remains the last locally verified send.

A progress reply was sent through Apple Mail from WebDev to Leo in the existing project thread, verified in Sent at **21:56 on December 12**. It described completed planning, Supabase setup in progress, the upcoming foundation work and the proposed pilot/full-delivery split. No claim of deployed functionality was made. The local ignored receipt is recorded for duplicate prevention.

The every-48-hour Codex progress automation remains active. It reads repository evidence before replying; it does not implement the application between scheduled updates and requires the local app/device/mail access to be available.

## Remaining implementation

Hosted deployment and live verification; private Storage; CSV/XLSX imports; document/website ingestion; job queue; Gemini integration; mappings/descriptions; invoice wizards; transaction history; graph; exports/MSA; load tests; production recovery and UAT. No Gemini key or Envato assets were used. P01–P04 are in progress, not fully complete: cloud setup, Storage policies and imports remain outstanding.
