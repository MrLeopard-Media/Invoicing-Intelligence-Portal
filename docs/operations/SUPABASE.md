# Supabase setup and deployment runbook

Current state: no Supabase project selected, provisioned or modified. The user authorized browser-assisted setup; missing organization/region/budget decisions should be resolved from the account/project context before creating resources. Local [schema draft](../../db/design/schema.sql) is reviewable but not a production migration.

## Setup order

1. Identify intended organization, project ownership, environment names and data region. Prefer distinct development/staging/production projects as budget permits. Do not reuse an unrelated existing database.
2. Confirm plan, monthly budget and backup requirements. Record project reference and region, never credentials, in environment-specific local configuration.
3. Install pinned supported tooling during P01; initialize Supabase local config. Review generated files before committing. Do not apply `db/design/schema.sql` directly to production.
4. Convert draft to ordered migrations: schema/constraints → Auth FKs → domain triggers/transactional commands → RLS and grants → private Storage policies → vector extension/indexes. Generate TypeScript database types from the resulting schema.
5. Configure invite-only Auth and redirect URLs for local/staging/production. Bootstrap first admin through a controlled setup procedure. No default/shared admin password.
6. Create private upload/export buckets with file size/type limits. Validate access with standard users before adding real files.
7. Configure backend secrets through hosting secret stores. Frontend gets project URL and public publishable key only. Worker gets minimum required DB/storage/provider access; never expose a service key in `NEXT_PUBLIC_*`.
8. Run migrations and synthetic seeds in development; execute isolation/integrity tests. Promote reviewed migrations to staging and exercise the complete workflow. Production deployment follows UAT and backup validation.

## Planned environment variables

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
API_SUPABASE_URL
API_SUPABASE_JWT_ISSUER
DATABASE_URL
SUPABASE_SERVICE_ROLE_KEY       # server only, if required
REDIS_URL
GEMINI_API_KEY                  # server only
AI_MODEL_ID
AI_EMBEDDING_MODEL_ID
AI_EMBEDDING_DIMENSIONS
AI_MAX_JOB_COST_USD
APP_BASE_URL
API_BASE_URL
```

These are names, not populated credentials. Model/version/limits must be explicit and validated at startup. Do not print environment values in diagnostics. Supply `.env.example` with placeholders when application configuration is implemented.

## Backups and recovery

Agree RPO/RTO and plan availability. Supabase database backup coverage does not replace a separate recovery plan for Storage objects; verify both. Export encrypted backups to an approved location if required. Restore into an isolated project, verify row counts and foreign keys, test object downloads and authorization, then reconcile pending jobs. Keep audit and export retention aligned with business policy. Review [Supabase backup documentation](https://supabase.com/docs/guides/platform/backups) before purchasing/configuring backup options; current plan features were not priced in this task.

## Deployment and rollback

Use additive backward-compatible migrations first; deploy API/worker before UI that depends on new contracts. Confirm health, queue connectivity, Auth redirects, private downloads, one mapping job and one assessment after deployment. Roll back application version first where compatible. Destructive schema changes require a separate migration/restore strategy; never reset a live project to fix a failed deployment. Record deployment version, migration IDs and smoke-test evidence in STATUS.md.
