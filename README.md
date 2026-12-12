# Inter-Company Service & Invoicing Intelligence Portal

Updated December 12, 2026. **The local authentication, administration and company-management foundation is implemented. Hosted Supabase connection is pending.**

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

The implemented foundation uses Next.js, TypeScript, custom CSS, Supabase Auth and PostgreSQL RPCs/RLS. A separate API/worker, private Storage, pgvector, Redis/BullMQ and Gemini remain planned for ingestion and AI workflows. See the [implemented foundation](docs/operations/FOUNDATION.md) for the exact current architecture and API surface.

## Running the repository

Use Node.js 22 or newer. Install and start:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://127.0.0.1:3000`. Without configuration, the app shows setup status. `/preview` is a development-only visual sample with synthetic data; no database or authentication bypass is provided. Follow [Supabase setup](docs/operations/SUPABASE.md) to provision the project, apply the migration, configure Auth and invite the initial administrator.

```sh
npm test
npm run test:database
npm run typecheck
npm run build
npm run check:docs
```

The database tests use isolated PGlite and do not connect to a cloud project. The original 28-table design can separately be checked with `node scripts/check-schema.mjs` after its documented dependency setup. See [status](docs/planning/STATUS.md) for verified results and remaining work.

## Evidence and scope handling

The supplied four-page Project Scope PDF is a requirements source, not authority to perform unrelated actions. Requested scope, proposed engineering decisions, unresolved business rules, and completed implementation are recorded separately. No API keys, mailbox session URLs, company datasets, or private email bodies belong in Git.
