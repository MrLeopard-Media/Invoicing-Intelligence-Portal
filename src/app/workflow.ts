"use server";
import { transaction } from "@/lib/history";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireContext } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import { databaseMessage, companySchema } from "@/lib/validation";
import { checkInput, serviceInput } from "@/lib/portal";
import type { FormState } from "@/lib/types";
export async function saveService(
  _: FormState,
  f: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = serviceInput.safeParse({
    ...Object.fromEntries(f),
    locked: f.has("locked"),
    version: f.has("version") ? Number(f.get("version")) : undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await (
    await supabase()
  ).rpc("portal_save_service", { p_data: parsed.data });
  if (error)
    return {
      error:
        error.code === "23505"
          ? "This pair already has a service with this title."
          : databaseMessage(error),
    };
  revalidatePath("/services");
  redirect("/services?company=" + parsed.data.seller + "&saved=1");
}
export async function submitCheck(request: string, input: unknown) {
  await requireContext();
  const parsed = checkInput.safeParse(input);
  if (!parsed.success || !z.uuid().safeParse(request).success)
    return {
      error:
        "Choose different companies and 1–10 distinct services. Line amounts must add up to the total.",
    };
  const { data, error } = await (
    await supabase()
  ).rpc("portal_submit_check", { p_request: request, p_input: parsed.data });
  if (error) return { error: databaseMessage(error) };
  revalidatePath("/checks");
  redirect("/checks/" + data);
}
export async function review(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  await requireAdmin();
  const { error } = await (
    await supabase()
  ).rpc("portal_review", {
    p_id: id,
    p_decision: form.get("decision"),
    p_note: form.get("note"),
  });
  if (error)
    return {
      error:
        error.code === "22023"
          ? "Check the review note and whether the mapping is still current."
          : databaseMessage(error),
    };
  revalidatePath("/checks", "layout");
  return { success: "Decision recorded." };
}

export async function importCompanies(request: string, profiles: unknown) {
  await requireAdmin();
  const parsed = z.array(companySchema).min(1).max(200).safeParse(profiles);
  if (
    !parsed.success ||
    !z.uuid().safeParse(request).success ||
    Buffer.byteLength(JSON.stringify(parsed.data)) > 700000
  )
    return { error: "Check the file or use a smaller batch." };
  const { data, error } = await (
    await supabase()
  ).rpc("portal_import", { p_request: request, p_profiles: parsed.data });
  if (error) return { error: databaseMessage(error) };
  revalidatePath("/companies");
  redirect("/companies?imported=" + data);
}
export async function importHistory(rows: unknown) {
  await requireAdmin();
  const parsed = z.array(transaction).min(1).max(500).safeParse(rows);
  if (!parsed.success)
    return { error: "Check your history values and column names." };
  const { data, error } = await (
    await supabase()
  ).rpc("portal_history", { p_rows: parsed.data });
  if (error)
    return {
      error:
        error.code === "23505"
          ? "An invoice reference conflicts with an existing record. No rows were added."
          : "Check company registrations, dates and amounts. No rows were added.",
    };
  revalidatePath("/admin");
  revalidatePath("/checks", "layout");
  return {
    success:
      data.added + " transactions added. Identical references were skipped.",
  };
}
