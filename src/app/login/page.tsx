import Link from "next/link";
import { Layers3, ShieldCheck, Building2, FileCheck2 } from "lucide-react";
import { Brand } from "@/components/shell";
import { LoginForm } from "@/components/forms";
import { openSample } from "@/app/actions";
import { demoMode, supabaseConfigured } from "@/lib/config";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="login-page">
      <section className="login-story">
        <Brand />
        <div>
          <p className="eyebrow">CLARITY ACROSS EVERY COMPANY</p>
          <h1>
            Better context.
            <br />
            Better decisions.
          </h1>
          <p>
            A connected workspace for your company network, service
            relationships, and invoicing intelligence.
          </p>
          <div className="login-orbit" aria-hidden="true">
            <Layers3 size={58} />
            <span className="orbit o1">
              <Building2 />
            </span>
            <span className="orbit o2">
              <ShieldCheck />
            </span>
            <span className="orbit o3">
              <FileCheck2 />
            </span>
          </div>
        </div>
        <p className="story-footer">
          Every relationship has a reason. Every decision has a record.
        </p>
      </section>
      <section className="login-form-section">
        <div className="login-form-wrap">
          <span className="badge">SECURE WORKSPACE</span>
          <h2>Welcome back.</h2>
          <p className="login-intro">Sign in to manage your company network.</p>
          {!supabaseConfigured() && (
            <p className="notice">
              Your workspace is being connected to Supabase.{" "}
              <Link href="/setup">View setup status</Link>.
            </p>
          )}
          {params.error && (
            <p className="notice danger">
              This sign-in link is invalid or expired. Request a new link.
            </p>
          )}
          {demoMode() ? (
            <form action={openSample}>
              <p className="notice">
                Local demonstration with synthetic records. Changes reset when
                the demo stops. Email delivery is disabled.
              </p>
              <button className="button primary full">
                Open sample workspace
              </button>
            </form>
          ) : (
            <>
              <LoginForm configured={supabaseConfigured()} />
              <div className="sample-entry">
                <Link className="button secondary full" href="/demo">
                  Open sample workspace
                </Link>
                <p className="small">
                  Try a sample administrator account with fictional data. No
                  password needed.
                </p>
              </div>
            </>
          )}
        </div>
        <p className="login-footer">
          <ShieldCheck size={15} />
          Company-scoped access · Protected company records
        </p>
      </section>
    </main>
  );
}
