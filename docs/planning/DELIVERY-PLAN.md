# Delivery plan

Baseline December 12, 2026; timezone Asia/Dhaka. User selected **December 22 pilot, January 9 full delivery**. Leo's original email says December 22 full delivery. The revised target has not been agreed with Leo; report this as a schedule risk, not an approved extension.

## Milestones

| Dates | Work and demonstrable exit criteria |
| --- | --- |
| Dec 12–14 | Scope/schema/API review; resolve region/provider/budget; obtain sample data and reviewers; scaffold monorepo and environments; baseline security tests. |
| Dec 15–18 | Auth, admin console, company assignments, profiles/imports, catalog extraction and crawl jobs. Demonstrate assigned-company isolation and visible import errors. |
| Dec 19–22 | Mapping/description pipelines and both wizards on 10–25 representative companies, 100 descriptions per direction where evidence supports them; progress, reasons, allocation and review. Pilot demo Dec 22. |
| Dec 23–26 | Manual map/description edits, locks, two-step regeneration, atomic publication, directory restrictions, audit completeness, PDF/CSV report exports. |
| Dec 27–Jan 2 | Delta invalidation, history import/circular guardrail, interactive graph, reviewed Contract/MSA draft export, full scope integration and scale preparation. Feature-complete target Jan 2. |
| Jan 3–6 | 1,000-company synthetic load tests, selected 1,000+ description jobs, AI evaluation, authorization/adversarial tests, failures/retries, backup/restore rehearsal. |
| Jan 7–9 | Stakeholder UAT, fixes, production configuration, deployment, smoke tests, user guide and handover. |

## Pilot definition

The pilot is a controlled review release, using synthetic or specifically approved sample records. It demonstrates login → admin onboarding → mapping → descriptions → lookup → pre-flight → human review. A small valid dataset can exercise both CSV/XLSX and PDF extraction, with errors explicitly shown. Operational acceptance is gated by company isolation, correct seller/buyer direction, exact amounts, preserved evidence, and no false “compliant” status when inputs are unknown. Features scheduled after December 22 are clearly identified in the demo; this is not full-scope acceptance.

## Capacity and dependencies

This is an aggressive plan assuming focused daily engineering work, prompt reviews and access, a reusable component library, and a designated business/domain reviewer. It is not a guarantee or an autonomous development schedule. The two-day automation reports work; feature development still requires active project execution.

Critical path: sample data + scope decisions → secure schema/Auth → ingestion quality → mapped evidence → compatible descriptions → assessment/review → evaluation/UAT. Frontend progress cannot compensate for missing policy/pricing/history evidence. Resolve blockers by named decision dates; revise milestones when inputs slip.

## Delivery controls

- Daily local status/backlog evidence update after work; email progress every 48 hours.
- Each feature requires acceptance evidence and permission tests, not merely a screenshot or a model response.
- Freeze the pilot demo dataset December 20; freeze full-scope feature work January 2 unless fixing acceptance failures.
- No silent scope cuts. If capacity falls short, report impact, propose explicit staging, and retain all required features in backlog.
- Full release requires the [test plan](TEST-PLAN.md), business sign-off and an agreed deployment/rollback owner.
