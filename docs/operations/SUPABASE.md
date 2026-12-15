# Supabase setup and deployment runbook

Provisioning is deferred to the organization Supabase account. No hosted project was found in the personal organization. Confirm the destination, region and environment with the project owner before creating resources.

## Provision and migrate

1. Create a development project in the organization account and store the database password privately. For an existing populated environment, follow the migration precautions in the [V1 guide](V1.md).
2. Keep the Data API enabled. Disable automatic grants to new tables and enable automatic RLS. Keep exposed schemas at `public` and `graphql_public`; do not expose `app`.
3. Apply the [foundation migration](../../supabase/migrations/202612120001_foundation.sql) followed by the [workflow migration](../../supabase/migrations/202612150001_portal.sql) in the SQL editor, or review the linked project and run `supabase db push` with the official CLI. Apply each migration once. Keep the independent `db/design/schema.sql` out of this database.
4. Record only project reference and region in operational notes. Put URL and keys in ignored `.env.local` using [.env.example](../../.env.example). Never print credential values to logs. `SUPABASE_SERVICE_ROLE_KEY` is server-only and must never have a `NEXT_PUBLIC_` prefix.
5. Restart Next.js after changing environment configuration. For local operation, choose one canonical origin: `APP_BASE_URL=http://127.0.0.1:3000` and open that origin consistently. `localhost` and `127.0.0.1` have different cookies.

## Authentication configuration

Disable public signup and anonymous accounts. Enable email/password authentication, enforce a minimum 12-character password, and require email verification. The local [Supabase configuration](../../supabase/config.toml) expresses the development defaults; hosted dashboard settings must be applied separately.

Set Auth Site URL to the app's canonical origin. Allow its `/auth/callback` redirect and equivalent approved staging/production callback URLs. Configure SMTP/delivery before inviting external testers; test actual delivery and expiry. Do not assume the default mail service permits every recipient or production volume.

Use token-hash links in the Auth email templates so invitations and recovery work across browsers without relying on a PKCE verifier from the initiating administrator:

Invitation template link:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite">Accept invitation</a>
```

Recovery template link:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Reset password</a>
```

The route exchanges the one-time token, sets the session cookie and redirects to `/account/password`. Do not add these URLs or tokens to logs. Supabase's authentication-token expiry and the application's seven-day invitation-claim window are separate controls. Expired/replayed links must fail safely. PKCE `/auth/callback` is also implemented for compatible code-based flows.

## First administrator

After both migrations, URL, server-only key, Site URL and invitation template are configured:

```sh
npm run bootstrap:admin -- webdev@mrleopard.media
```

This sends an Auth invitation and calls the service-role-only one-time bootstrap RPC. It creates the MRLEOPARD workspace and its first admin. The user follows the email and sets their own password. No default/shared password is created. This command is not a general member provisioning tool: if invitation succeeds and bootstrap fails, inspect Auth and workspace state before retrying; do not delete users or rerun blindly. A project operator can call the bootstrap RPC with the already-created Auth user UUID if the workspace is still absent.

Subsequent invitations use `/admin`. Company assignments can be set after the invitee has accepted and their membership exists. Email failure is surfaced separately from the saved access invitation; an existing verified Auth user may sign in to claim their pending access. Membership roles are never read from user-editable Auth metadata.

## Hosted acceptance checklist

Use synthetic records in the named development project:

- Admin accepts invitation, sets password, signs in, signs out and recovers access.
- Admin creates and edits a company; refresh proves persistence and immutable history.
- Duplicate jurisdiction/registration and stale edits fail without partial writes.
- Standard users see no companies until assigned. They then see full details for assigned companies and limited buyer directory entries for other active companies.
- Direct authenticated RPC/table attempts cannot mutate as a standard user or cross workspace boundaries.
- Disable member/revoke assignment and confirm the next request loses access.
- Archive hides the company from standard members; restore preserves history.
- Last-active-admin change is rejected; concurrent edits do not bypass it.
- Invite expiry, invalid/replayed recovery links and email-delivery failure display safe errors.
- Production `/preview` is unavailable. Browser console and server logs contain no credentials.

Record evidence in [STATUS.md](../planning/STATUS.md). PGlite tests simulate Auth/role boundaries and do not substitute for these hosted checks. Generate typed database bindings from the applied schema after provisioning.

## Later services and production

Private Storage buckets, vector indexes, ingestion jobs, and worker credentials are future work; do not configure nonexistent workflows as ready. New migrations must preserve the foundation's history and access boundary. Use separate staging/production environments as budget permits. Confirm region, monthly budget, SMTP, MFA/session policy, recovery objectives and retention before production.

Agree RPO/RTO and verify both database and Storage-object recovery. See [Supabase backup documentation](https://supabase.com/docs/guides/platform/backups) before selecting paid backup features. Deploy additive migrations, test in staging, then perform UAT. Roll back application versions first where compatible; never reset a live database to fix deployment failures.
