import { redirect } from "next/navigation";
import { ThemeSwitch } from "@/components/theme";
import Link from "next/link";
import { Brand } from "@/components/shell";
import { Database, CheckCircle2, Circle } from "lucide-react";
import { supabaseConfigured } from "@/lib/config";
export default function Setup() {
  if (supabaseConfigured()) redirect("/dashboard");
  return (
    <main className="setup-page">
      <div className="appearance">
        <ThemeSwitch />
      </div>
      <Brand />
      <section className="setup-content">
        <span className="setup-icon">
          <Database size={30} />
        </span>
        <p className="eyebrow">Workspace setup</p>
        <h1>Connection pending</h1>
        <p>
          The application is prepared for Supabase. Your project owner needs to
          finish the database connection before you can sign in.
        </p>
        <div className="panel setup-checklist">
          <div>
            <CheckCircle2 />
            <span>Company directory and service network</span>
          </div>
          <div>
            <CheckCircle2 />
            <span>Invoice checks and review history</span>
          </div>
          <div>
            <Circle />
            <span>Configure the workspace connection</span>
          </div>
          <div>
            <Circle />
            <span>Verify the database and invite the first administrator</span>
          </div>
        </div>
        <div className="heading-actions">
          <Link href="/login" className="button secondary">
            Go to sign in
          </Link>
          <Link href="/demo" className="button primary">
            Open sample workspace
          </Link>
        </div>
        <p className="muted small">
          The sample workspace uses fictional data. Changes reset on refresh.
        </p>
      </section>
    </main>
  );
}
