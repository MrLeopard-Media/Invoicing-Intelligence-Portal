"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabase } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { appOrigin, supabaseConfigured, demoMode } from "@/lib/config";
import {
  companySchema,
  loginSchema,
  inviteSchema,
  databaseMessage,
} from "@/lib/validation";
import type { FormState } from "@/lib/types";
export async function login(_: FormState, form: FormData): Promise<FormState> {
  if (!supabaseConfigured())
    return { error: "The workspace connection is being configured." };
  const input = loginSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Enter your email and password." };
  const client = await supabase();
  const { error } = await client.auth.signInWithPassword(input.data);
  if (error)
    return {
      error:
        "Sign-in failed. Check your credentials or request a password reset.",
    };
  redirect("/dashboard");
}
export async function logout() {
  if (supabaseConfigured()) await (await supabase()).auth.signOut();
  redirect("/login");
}
export async function resetPassword(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const email = z.email().safeParse(form.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  if (!supabaseConfigured())
    return { error: "The workspace connection is being configured." };
  await (
    await supabase()
  ).auth.resetPasswordForEmail(email.data, {
    redirectTo: `${appOrigin()}/auth/callback?next=/account/password`,
  });
  return {
    success:
      "If this email has an account, a password reset link will arrive shortly.",
  };
}
export async function updatePassword(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const password = z.string().min(12).max(200).safeParse(form.get("password"));
  if (!password.success) return { error: "Use at least 12 characters." };
  if (password.data !== form.get("confirm"))
    return { error: "The passwords do not match." };
  const client = await supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await client.auth.updateUser({ password: password.data });
  if (error)
    return {
      error:
        "Password could not be updated. Request a new reset link and try again.",
    };
  redirect("/dashboard");
}
export async function saveCompany(
  id: string | null,
  version: number | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  await requireAdmin();
  const result = companySchema.safeParse(Object.fromEntries(form));
  if (!result.success)
    return {
      error: "Please check the highlighted fields.",
      fields: result.error.flatten().fieldErrors,
    };
  const { data, error } = await (
    await supabase()
  ).rpc("portal_save_company", {
    p_profile: result.data,
    p_id: id,
    p_expected_version: version,
  });
  if (error) return { error: databaseMessage(error) };
  revalidatePath("/companies");
  revalidatePath("/dashboard");
  redirect(`/companies/${data}?saved=1`);
}
export async function archiveCompany(
  id: string,
  version: number,
  archive: boolean,
  _: FormState,
): Promise<FormState> {
  await requireAdmin();
  const { error } = await (
    await supabase()
  ).rpc("portal_archive_company", {
    p_id: id,
    p_expected_version: version,
    p_archive: archive,
  });
  if (error) return { error: databaseMessage(error) };
  revalidatePath("/companies");
  revalidatePath("/dashboard");
  revalidatePath(`/companies/${id}`);
  return {
    success: archive
      ? "Company archived. Historical records are preserved."
      : "Company restored.",
  };
}
export async function saveMember(
  id: string,
  version: number,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  await requireAdmin();
  const input = z
    .object({ role: z.enum(["admin", "user"]), companies: z.array(z.uuid()) })
    .safeParse({ role: form.get("role"), companies: form.getAll("companies") });
  if (!input.success) return { error: "Check the role and company selection." };
  const { error } = await (
    await supabase()
  ).rpc("portal_update_member", {
    p_id: id,
    p_expected_version: version,
    p_role: input.data.role,
    p_active: form.get("active") === "on",
    p_companies: input.data.companies,
  });
  if (error) return { error: databaseMessage(error) };
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  revalidatePath("/companies");
  return { success: "Access updated." };
}
export async function inviteMember(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = inviteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: "Enter a valid email address and role." };
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY)
    return {
      error:
        "Invitation delivery is not configured. Ask the project owner to configure the server-only key.",
    };
  const { error } = await (
    await supabase()
  ).rpc("portal_create_invitation", {
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });
  if (error) return { error: databaseMessage(error) };
  const sent = await supabaseAdmin().auth.admin.inviteUserByEmail(
    parsed.data.email,
    { redirectTo: `${appOrigin()}/auth/callback?next=/account/password` },
  );
  revalidatePath("/admin");
  if (sent.error)
    return {
      error:
        "Access invitation saved, but email delivery failed. If the person already has an account, they can sign in to accept; otherwise retry delivery.",
    };
  return {
    success:
      "Invitation sent. Company access can be assigned after they accept.",
  };
}

export async function openSample() {
  if (!demoMode()) redirect("/login");
  const client = await supabase();
  const { error } = await client.auth.signInWithPassword({
    email: "demo@example.test",
    password: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  });
  if (error)
    throw new Error("Restart the sample server to reset the workspace.");
  redirect("/dashboard");
}
