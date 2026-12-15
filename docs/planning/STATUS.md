# Project status

Updated December 15, 2026 (Asia/Dhaka). The proposed December 22 pilot and January 9 full delivery still need stakeholder confirmation. See [inputs for Leo](../LEO-INPUTS.md).

## V1 release candidate

GitHub ownership transferred to [MrLeopard-Media](https://github.com/MrLeopard-Media/Invoicing-Intelligence-Portal). The repository remains public. Keep pilot files, secrets and private communications outside Git.

- [Foundation](../operations/FOUNDATION.md) includes Supabase SSR authentication, invitation and recovery flows, member roles and assignments, audit history and versioned company management.
- [V1 workflow](../operations/V1.md) adds company import preview, a filterable relationship chart and table, directional service mappings, catalog evidence, optional Gemini drafting, invoice allocation, historical billing flags, review decisions, CSV and browser print exports.
- Two migrations define twelve private tables. Hosted setup is deferred to the organization account. The personal organization showed no existing project to transfer. No Vercel production release has been made.

## Verification

Local validation covered the production build, type checking, 11 application tests and 32 isolated database checks using PGlite with simulated Auth identities. Browser checks covered opening the sample workspace, switching service direction, exact two-line allocation, saving and reopening a review, admin history and CSV duplicate preview. Chrome reported an injected body attribute during hydration. The clean in-app browser did not reproduce the warning.

## Remaining work

The pilot depends on the [organization setup and hosted acceptance checks](../operations/SUPABASE.md), real email delivery and business sign-off. Gemini provider calls are untested. Private file retention, OCR, crawling, background jobs, bulk AI generation, pricing and jurisdiction validation, graph scale validation, MSA, performance, recovery and production UAT remain open. The target dates are at risk until these dependencies are agreed.

## Communication

The December 14 scheduled run did not send an email. Neither Roundcube nor Apple Mail was accessible to the run, so the latest replies and Sent folder could not be checked. Review both before sending a catch-up reply. December 12 remains the last locally verified send.

A progress reply was sent through Apple Mail from WebDev to Leo in the existing project thread, verified in Sent at **21:56 on December 12**. It described completed planning, Supabase setup in progress, the upcoming foundation work and the proposed pilot/full-delivery split. No claim of deployed functionality was made. The local ignored receipt is recorded for duplicate prevention.

The every-48-hour Codex progress automation remains active. It reads repository evidence before replying; it does not implement the application between scheduled updates and requires the local app/device/mail access to be available.
