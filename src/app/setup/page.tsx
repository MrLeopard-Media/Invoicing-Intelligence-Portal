import Link from "next/link";
import { Brand } from "@/components/shell";
import { Database, CheckCircle2, Circle } from "lucide-react";
import { supabaseConfigured } from "@/lib/config";
export default function Setup() {
  return (
    <main className="setup-page">
      <Brand />
      <section className="setup-content">
        <span className="setup-icon">
          <Database size={30} />
        </span>
        <p className="eyebrow">WORKSPACE SETUP</p>
        <h1>
          A strong foundation.
          <br />
          Ready to connect.
        </h1>
        <p>
          The application is prepared for Supabase. Your project owner needs to
          finish the database connection before you can sign in.
        </p>
        <div className="panel setup-checklist">
          <div>
            <CheckCircle2 />
            <span>Application and company-management screens prepared</span>
          </div>
          <div>
            <CheckCircle2 />
            <span>Database migration and access-control checks prepared</span>
          </div>
          <div>
            {supabaseConfigured() ? <CheckCircle2 /> : <Circle />}
            <span>Connect the Supabase project and apply its migration</span>
          </div>
          <div>
            <Circle />
            <span>Invite the first workspace administrator</span>
          </div>
        </div>
        <div className="heading-actions">
          <Link href="/login" className="button primary">
            Go to sign in
          </Link>
          {process.env.NODE_ENV !== "production" && (
            <Link href="/preview" className="button secondary">
              View sample design
            </Link>
          )}
        </div>
        <p className="muted small">
          No sample company is stored in your database.
        </p>
      </section>
    </main>
  );
}
