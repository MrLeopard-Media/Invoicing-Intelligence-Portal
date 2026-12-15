import { ThemeSwitch } from "@/components/theme";
import "./login.css";
import Link from "next/link";
import { InvoiceExample } from "@/components/invoice-example";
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
      <div className="appearance">
        <ThemeSwitch />
      </div>
      <section className="login-story">
        <svg
          aria-hidden="true"
          viewBox="0 0 720 350"
          preserveAspectRatio="none"
          className="engraving"
          fill="none"
        >
          {Array.from({ length: 36 }, (_, i) => (
            <path
              key={i}
              d={`M-5 ${125 + i * 5} C 210 ${390 - i * 9},510 ${-60 + i * 13},725 ${24 + i * 4}`}
              stroke={i < 18 ? "var(--blue)" : "var(--teal)"}
            />
          ))}
        </svg>
        <Brand />
        <div className="login-feature">
          <h1>Check invoices between companies</h1>
          <p>
            Match each service to a seller and buyer, check the amounts and
            record your decision.
          </p>
          <InvoiceExample />
        </div>
      </section>
      <section className="login-form-section">
        <div className="login-form-wrap">
          <Brand />
          <h2>Sign in to Interlink</h2>
          <p className="login-intro">
            Use the email address on your workspace invitation
          </p>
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
                  Explore fictional records without a password.
                </p>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
