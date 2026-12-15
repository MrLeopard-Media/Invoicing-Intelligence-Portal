import { createClient } from "@supabase/supabase-js";
const email = process.argv[2];
if (!email || !email.includes("@"))
  throw new Error("Usage: npm run bootstrap:admin -- admin@example.com");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key)
  throw new Error(
    "Set Supabase URL and server-only service role key in .env.local.",
  );
const client = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const origin = new URL(process.env.APP_BASE_URL || "http://127.0.0.1:3000")
  .origin;
const { data, error } = await client.auth.admin.inviteUserByEmail(email, {
  redirectTo: `${origin}/auth/callback?next=/account/password`,
});
if (error)
  throw new Error(
    "Could not invite initial administrator. Check the Auth dashboard for an existing account before retrying.",
  );
const result = await client.rpc("portal_bootstrap_admin", {
  p_user_id: data.user.id,
  p_workspace_name: "MRLEOPARD Workspace",
});
if (result.error)
  throw new Error(
    "Auth invitation sent, but workspace bootstrap failed. Check whether a workspace already exists before retrying.",
  );
console.log(
  "Workspace initialized. Administrator invitation sent. Complete the invitation through email.",
);
