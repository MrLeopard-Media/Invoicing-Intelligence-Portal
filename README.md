# Inter-Company Service & Invoicing Intelligence Portal

Updated December 15, 2026. **Interlink V1 release candidate** is ready for local review. Hosted setup is pending in the organization account.

Staff can look up seller and buyer relationships, maintain service descriptions, check invoice allocations against recorded mappings and billing history, and record human decisions. The [V1 guide and schema](docs/operations/V1.md) distinguish working features from the longer-term design. See [inputs for Leo](docs/LEO-INPUTS.md) for pilot decisions.

## Show the sample account

[Open the public demo](https://invoicing-intelligence-portal.vercel.app/demo) or choose **Open sample workspace** from setup or login. Anyone with the link can try the fictional administrator profile `demo@example.test` without a password. No Supabase identity or real workspace permissions are granted. Changes live in the current tab’s memory and reset on refresh. Use only fictional information.

Try **Try a mapped pair**, enter 1234.57, select the two mapped services and click **Split equally**. Run the check, record a sample decision and verify the change under Overview. The sample evaluates mappings and arithmetic only. Company records are fixed, member changes are simulated and email, file imports and AI are unavailable. The separate local demo below runs the full development database fixture.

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

The implemented foundation uses Next.js, TypeScript, custom CSS, Supabase Auth and PostgreSQL RPCs/RLS. Gemini drafting is optional. Private Storage and asynchronous bulk processing remain planned. See the [implemented foundation](docs/operations/FOUNDATION.md) for the exact current architecture and API surface.

## Running the repository

Use Node.js 22.13 or newer. For the interactive sample with synthetic data, run

```sh
npm ci
npm run demo
```

Open [the sample workspace](http://127.0.0.1:3100/login). Changes reset on shutdown. The demo uses local PGlite and simulated authentication. Stop it before starting a separate dev instance.

For a hosted Supabase connection, configure the values in .env.local before starting.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://127.0.0.1:3000`. Without configuration, the app shows setup status. `/preview` is a development-only visual sample with synthetic data; no database or authentication bypass is provided. Follow [Supabase setup](docs/operations/SUPABASE.md) to provision the project, apply both migrations, configure Auth and invite the initial administrator.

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
