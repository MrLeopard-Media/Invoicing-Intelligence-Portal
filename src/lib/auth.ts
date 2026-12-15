import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "./config";
import { supabase } from "./supabase/server";
import type { Context } from "./types";
export const requireContext = cache(async () => {
  if (!supabaseConfigured()) redirect("/setup");
  const client = await supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await client.rpc("portal_context");
  if (error)
    throw new Error(
      "Workspace connection failed. Check that the foundation migration is applied.",
    );
  if (!data) redirect("/access-pending");
  return data as Context;
});
export async function requireAdmin() {
  const context = await requireContext();
  if (context.member.role !== "admin") redirect("/dashboard");
  return context;
}
