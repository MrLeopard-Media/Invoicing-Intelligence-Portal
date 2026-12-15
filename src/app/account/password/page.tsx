import { ThemeSwitch } from "@/components/theme";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/config";
import { PasswordForm } from "@/components/forms";
export default async function Password() {
  if (!supabaseConfigured()) redirect("/setup");
  const {
    data: { user },
  } = await (await supabase()).auth.getUser();
  if (!user) redirect("/login");
  return (
    <main className="standalone">
      <div className="appearance">
        <ThemeSwitch />
      </div>
      <section className="panel auth-card">
        <p className="eyebrow">Account security</p>
        <h1>Set your password</h1>
        <p>Choose a unique password with at least 12 characters.</p>
        <PasswordForm />
      </section>
    </main>
  );
}
