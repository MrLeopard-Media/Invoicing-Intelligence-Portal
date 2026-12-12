import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicConfig } from "@/lib/config";
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Invitation delivery is not configured.");
  return createClient(publicConfig().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
