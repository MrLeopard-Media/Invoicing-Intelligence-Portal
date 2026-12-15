import Link from "next/link";
import {
  Building2,
  ArrowUpRight,
  ClipboardCheck,
  Network,
  Plus,
} from "lucide-react";
import { requireContext } from "@/lib/auth";
import { directory, checks } from "@/lib/queries";
import { decisions, findings, money } from "@/lib/portal";
export default async function Dashboard() {
  const [ctx, entities, records] = await Promise.all([
    requireContext(),
    directory(),
    checks(),
  ]);
  const own = entities.filter((e) => e.assigned),
    pending = records.filter((c) => !c.decision),
    flagged = pending.filter((c) => c.stale || c.report.status !== "mapped");
  const admin = ctx.member.role === "admin";
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">WORKSPACE OVERVIEW</p>
          <h1>Invoice review desk</h1>
          <p>Track company relationships and check proposed transactions.</p>
        </div>
        {own.length && entities.length > 1 ? (
          <Link className="button primary" href="/checks/new">
            <Plus size={17} />
            New invoice check
          </Link>
        ) : admin ? (
          <Link className="button primary" href="/companies/new">
            Add company
          </Link>
        ) : null}
      </div>
      <section className="directory-stats desk">
        <div>
          <span className="metric-icon">
            <Building2 size={21} />
          </span>
          <div>
            <strong>{own.length}</strong>
            <span>Active companies in scope</span>
          </div>
        </div>
        <div>
          <span className="metric-icon violet">
            <ClipboardCheck size={21} />
          </span>
          <div>
            <strong>{pending.length}</strong>
            <span>Pending in latest {records.length} checks</span>
          </div>
        </div>
        <div>
          <span className="metric-icon amber">
            <Network size={21} />
          </span>
          <div>
            <strong>{flagged.length}</strong>
            <span>Pending with exceptions</span>
          </div>
        </div>
      </section>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-toolbar">
            <div>
              <h2>Recent checks</h2>
              <p>Latest proposals and review decisions</p>
            </div>
            <Link className="text-link" href="/checks">
              View history →
            </Link>
          </div>
          {!records.length ? (
            <div className="empty-state">
              <ClipboardCheck size={28} />
              <h3>No proposals yet</h3>
              <p>Start with two companies and a service mapping.</p>
              <Link className="text-link" href="/services">
                Open service network →
              </Link>
            </div>
          ) : (
            <div className="recent-list">
              {records.slice(0, 7).map((c) => (
                <Link href={"/checks/" + c.id} key={c.id}>
                  <span className="company-logo">
                    <ArrowUpRight size={18} />
                  </span>
                  <div className="grow">
                    <strong>
                      {c.report.seller} → {c.report.buyer}
                    </strong>
                    <span>
                      {money(c.report.total, c.report.currency)} ·{" "}
                      {c.created_at.slice(0, 10)}
                    </span>
                  </div>
                  <span className="badge">
                    {c.decision
                      ? decisions[c.decision]
                      : c.stale
                        ? "Outdated"
                        : findings[c.report.status]}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
        <aside>
          <section className="panel desk-links">
            <h2>Quick actions</h2>
            <Link href="/services">
              <Network size={18} />
              Find a service <ArrowUpRight size={16} />
            </Link>
            <Link href="/companies">
              <Building2 size={18} />
              Browse companies <ArrowUpRight size={16} />
            </Link>
            {admin && (
              <Link href="/companies/import">
                <Plus size={18} />
                Import companies <ArrowUpRight size={16} />
              </Link>
            )}
          </section>
          <section className="panel">
            <div className="panel-toolbar">
              <h2>Company shortcuts</h2>
            </div>
            <div className="recent-list">
              {own.slice(0, 5).map((e) => (
                <Link key={e.id} href={"/services?company=" + e.id}>
                  <span className="company-logo">{e.country}</span>
                  <div className="grow">
                    <strong>{e.name}</strong>
                    <span>Service network</span>
                  </div>
                </Link>
              ))}
            </div>
            {!own.length && (
              <p className="empty-state compact">
                {admin
                  ? "Add a company to get started."
                  : "Ask an administrator for company access."}
              </p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
