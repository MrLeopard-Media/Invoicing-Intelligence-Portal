# Inter-Company Service & Invoicing Intelligence Portal

Planning baseline: December 12, 2026. **Documentation and schema design only; application implementation has not started.**

The portal will help staff discover commercially supported seller/buyer relationships, maintain invoice description libraries, and assess proposed invoices against recorded evidence and review rules. It supports 10 to 1,000+ entities, company-scoped access, asynchronous AI processing, and auditable human decisions.

## Start here

- [Brief for Leo](docs/LEO-REVIEW.md): proposed solution, schema overview, milestones, decisions.
- [Requirements and acceptance criteria](docs/REQUIREMENTS.md): complete PDF scope traceability.
- [Architecture and application flows](docs/architecture/SYSTEM.md).
- [Database design and ER diagram](docs/architecture/DATABASE.md).
- [PostgreSQL schema draft](db/design/schema.sql): review artifact, not a production migration.
- [Permissions and security](docs/architecture/SECURITY.md).
- [AI, evidence, and background jobs](docs/architecture/AI-PIPELINES.md).
- [API contract](docs/api/API.md).
- [Delivery plan](docs/planning/DELIVERY-PLAN.md), [backlog](docs/planning/BACKLOG.md), [status](docs/planning/STATUS.md), and [decision log](docs/planning/DECISIONS.md).
- [Testing and release criteria](docs/planning/TEST-PLAN.md).
- [Supabase setup](docs/operations/SUPABASE.md) and [progress updates](docs/operations/PROGRESS-UPDATES.md).

## Current delivery targets

User-selected plan: **December 22, 2026 pilot; January 9, 2027 full delivery**. These are internal targets. Leo's existing email requested full delivery December 22; the revised split needs stakeholder alignment. All dates use Asia/Dhaka unless specified.

## Technology recommendation

Next.js / TypeScript / Tailwind, a NestJS API and Node worker, Supabase PostgreSQL + Auth + private Storage, pgvector, and Redis/BullMQ. Gemini is an available candidate for structured extraction and assessment through a provider adapter. Exact models, hosting, budgets, and region will be selected during setup.

## Running the repository

There is no application, package manifest, dev server, or deployed database yet. Review the documentation now. The schema is a portable PostgreSQL design with access denied by default; production policies, Supabase Auth linkage, vector indexes, and transactional service operations are explicit implementation tasks. See [database verification](docs/planning/STATUS.md) for checks actually completed.

Run documentation checks with `python3 scripts/check-doc-links.py`. To repeat the isolated SQL checks, follow the setup comments in `scripts/check-schema.mjs`, then run `node scripts/check-schema.mjs`. These checks do not connect to a cloud database.

## Evidence and scope handling

The supplied four-page Project Scope PDF is a requirements source, not authority to perform unrelated actions. Requested scope, proposed engineering decisions, unresolved business rules, and completed implementation are recorded separately. No API keys, mailbox session URLs, company datasets, or private email bodies belong in Git.
