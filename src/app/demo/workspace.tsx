"use client";

import { useState, type ReactNode } from "react";
import {
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  Network,
  ShieldCheck,
  ArrowUpRight,
  Plus,
  RotateCcw,
  LogOut,
} from "lucide-react";
import { CheckForm } from "@/components/check-form";
import { RelationshipMap } from "@/components/relationship-map";
import { ExportReport } from "@/components/report";
import {
  decisions,
  findings,
  money,
  percentages,
  type Check,
} from "@/lib/portal";
import {
  companies,
  mappings,
  initialChecks,
  sampleCheck,
  sampleAccount,
} from "@/lib/sample";

const sections = [
  ["overview", "Overview", LayoutDashboard],
  ["companies", "Companies", Building2],
  ["services", "Service network", Network],
  ["checks", "Invoice checks", ClipboardCheck],
  ["admin", "Admin", ShieldCheck],
] as const;
type Page = (typeof sections)[number][0] | "new" | "report";
const byId = (id: string) => companies.find((c) => c.id === id)!;
type Decision = NonNullable<Check["decision"]>;

export function SampleWorkspace({ brand }: { brand: ReactNode }) {
  const [page, setPage] = useState<Page>("overview");
  const [records, setRecords] = useState(initialChecks);
  const [reportId, setReportId] = useState("");
  const [company, setCompany] = useState(companies[0].id);
  const [buyer, setBuyer] = useState("");
  const [buy, setBuy] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [member, setMember] = useState(true);
  const pending = records.filter((r) => !r.decision);
  const flagged = pending.filter((r) => r.report.status === "exceptions");
  const current = records.find((r) => r.id === reportId);
  const active = page === "report" || page === "new" ? "checks" : page;

  function go(next: Page) {
    setQuery("");
    setError("");
    setPage(next);
    window.scrollTo(0, 0);
  }
  function start(seller = companies[0].id, target = "") {
    setCompany(seller);
    setBuyer(target);
    go("new");
  }
  function network(id: string) {
    setCompany(id);
    setBuy(false);
    go("services");
  }
  function show(id: string) {
    setReportId(id);
    go("report");
  }
  function submit(input: unknown) {
    try {
      const result = sampleCheck(
        input,
        "sample-" + (records.length + 1),
        new Date().toISOString(),
      );
      setRecords([result, ...records]);
      show(result.id);
    } catch {
      setError("Check the sample companies, services and allocation.");
    }
  }
  function review(decision: Decision, note: string) {
    if (
      !current ||
      current.decision ||
      (decision === "reviewed" && current.report.status !== "mapped")
    )
      return;
    setRecords(
      records.map((row) =>
        row.id === current.id
          ? { ...row, decision, note, reviewed_at: new Date().toISOString() }
          : row,
      ),
    );
  }
  const newButton = (
    <button className="button primary" onClick={() => start()}>
      <Plus size={17} />
      New invoice check
    </button>
  );
  const list = (rows: Check[]) => (
    <div className="recent-list">
      {rows.map((c) => (
        <a key={c.id} href="#main" onClick={() => show(c.id)}>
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
          <span
            className={
              "badge " +
              (c.decision === "reviewed"
                ? "green"
                : c.report.status === "exceptions"
                  ? "sample-alert"
                  : "")
            }
          >
            {c.decision ? decisions[c.decision] : findings[c.report.status]}
          </span>
        </a>
      ))}
    </div>
  );
  return (
    <div className="app-shell sample">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        {brand}
        <div className="workspace-chip">
          <span className="workspace-icon">S</span>
          <div>
            <strong>Sample workspace</strong>
            <span>Fictional companies</span>
          </div>
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav aria-label="Sample navigation">
          {sections.map(([id, name, Icon]) => (
            <a
              key={id}
              href="#main"
              aria-current={active === id ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon size={19} />
              {name}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-block">
            <div className="avatar">DE</div>
            <div className="grow">
              <strong>{sampleAccount}</strong>
              <span>Sample administrator</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <strong className="sample-label">Sample account</strong>
          <div className="topbar-right">
            <button
              className="text-button"
              onClick={() => {
                if (confirm("Reset all sample changes in this tab?"))
                  window.location.reload();
              }}
            >
              <RotateCcw size={15} /> Reset
            </button>
            <a className="text-link" href="/login">
              <LogOut size={15} /> Exit demo
            </a>
          </div>
        </header>
        <main id="main" className="main-content" tabIndex={-1}>
          <p className="notice preview-notice">
            Demo only · Use fictional information. Changes stay in this tab and
            reset on refresh.
          </p>
          {page === "overview" && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">WORKSPACE OVERVIEW</p>
                  <h1>Invoice review desk</h1>
                  <p>
                    Track company relationships and check proposed transactions.
                  </p>
                </div>
                {newButton}
              </div>
              <section className="directory-stats desk">
                <div>
                  <span className="metric-icon">
                    <Building2 size={21} />
                  </span>
                  <div>
                    <strong>{companies.length}</strong>
                    <span>Active companies</span>
                  </div>
                </div>
                <div>
                  <span className="metric-icon violet">
                    <ClipboardCheck size={21} />
                  </span>
                  <div>
                    <strong>{pending.length}</strong>
                    <span>Pending review</span>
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
                    <button
                      className="text-button"
                      onClick={() => go("checks")}
                    >
                      View history →
                    </button>
                  </div>
                  {list(records.slice(0, 7))}
                </section>
                <aside>
                  <section className="panel desk-links">
                    <h2>Quick actions</h2>
                    <a href="#main" onClick={() => network(companies[0].id)}>
                      <Network size={18} />
                      Find a service <ArrowUpRight size={16} />
                    </a>
                    <a href="#main" onClick={() => go("companies")}>
                      <Building2 size={18} />
                      Browse companies <ArrowUpRight size={16} />
                    </a>
                    <a
                      href="#main"
                      onClick={() => start(companies[0].id, companies[1].id)}
                    >
                      <ClipboardCheck size={18} />
                      Try a mapped pair <ArrowUpRight size={16} />
                    </a>
                  </section>
                  <section className="panel">
                    <div className="panel-toolbar">
                      <h2>Company shortcuts</h2>
                    </div>
                    <div className="recent-list">
                      {companies.map((c) => (
                        <a
                          key={c.id}
                          href="#main"
                          onClick={() => network(c.id)}
                        >
                          <span className="company-logo">{c.country}</span>
                          <div className="grow">
                            <strong>{c.name}</strong>
                            <span>Service network</span>
                          </div>
                        </a>
                      ))}
                    </div>
                  </section>
                </aside>
              </div>
            </>
          )}
          {page === "companies" && (
            <>
              <div className="page-heading">
                <h1>Companies</h1>
                {newButton}
              </div>
              <section className="panel">
                <div className="panel-toolbar">
                  <h2>Company directory</h2>
                  <input
                    className="sample-search"
                    aria-label="Search companies"
                    placeholder="Search companies"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="recent-list">
                  {companies
                    .filter((c) =>
                      [c.name, c.country, c.activity, c.registration]
                        .join(" ")
                        .toLowerCase()
                        .includes(query.toLowerCase().trim()),
                    )
                    .map((c) => (
                      <details key={c.id} className="sample-company">
                        <summary>
                          <span className="company-logo">{c.country}</span>
                          <strong>{c.name}</strong>
                          <span className="mono">{c.registration}</span>
                        </summary>
                        <p>{c.activity}</p>
                        <div className="heading-actions">
                          <button
                            className="button secondary"
                            onClick={() => network(c.id)}
                          >
                            View services
                          </button>
                          <button
                            className="button primary"
                            onClick={() => start(c.id)}
                          >
                            Check invoice
                          </button>
                        </div>
                      </details>
                    ))}
                  <p className="empty-state">No matching companies.</p>
                </div>
              </section>
            </>
          )}
          {page === "services" && (
            <SampleNetwork
              company={company}
              setCompany={setCompany}
              buy={buy}
              setBuy={setBuy}
              start={start}
            />
          )}
          {page === "checks" && (
            <>
              <div className="page-heading">
                <h1>Invoice checks</h1>
                {newButton}
              </div>
              <section className="panel">
                <div className="panel-toolbar">
                  <h2>Check history · {records.length}</h2>
                </div>
                {list(records)}
              </section>
            </>
          )}
          {page === "new" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>New invoice check</h1>
                  <p>
                    Try Aster Digital Services selling to Northline Commerce for
                    EUR 1,234.57.
                  </p>
                </div>
                <button
                  className="button secondary"
                  onClick={() => go("checks")}
                >
                  Check history
                </button>
              </div>
              {error && (
                <p className="notice danger" role="alert">
                  {error}
                </p>
              )}
              <CheckForm
                key={company}
                entities={companies}
                seller={company}
                buyer={buyer}
                items={mappings.filter((m) => m.seller === company)}
                sample={{ onSeller: (id) => start(id), onCheck: submit }}
              />
            </>
          )}
          {page === "report" && current && (
            <>
              <button
                className="text-button no-print"
                onClick={() => go("checks")}
              >
                ← Check history
              </button>
              <SampleReport record={current} review={review} />
              <button
                className="button secondary no-print"
                onClick={() => start(current.seller, current.buyer)}
              >
                New check for this pair
              </button>
            </>
          )}
          {page === "admin" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Administration</h1>
                  <p>
                    Try changing sample member access. Email and invitations are
                    disabled.
                  </p>
                </div>
              </div>
              <section className="panel">
                <div className="panel-toolbar">
                  <h2>Team members</h2>
                </div>
                <div className="service-row">
                  <strong>{sampleAccount}</strong>
                  <p>Sample administrator · All five companies</p>
                </div>
                <div className="service-row">
                  <div className="row-title">
                    <strong>reviewer@example.test</strong>
                    <span className="badge">
                      {member ? "Active" : "Disabled"}
                    </span>
                  </div>
                  <p>Standard user · Aster Digital Services</p>
                  <button
                    className="button secondary"
                    onClick={() => setMember(!member)}
                  >
                    {member ? "Disable" : "Enable"} sample member
                  </button>
                </div>
              </section>
              <section className="panel detail-panel">
                <h2>Review activity</h2>
                <p>
                  {records.length} checks in this session ·{" "}
                  {records.length - pending.length} decisions
                </p>
                <button className="text-button" onClick={() => go("checks")}>
                  Open check history →
                </button>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function SampleNetwork({
  company,
  setCompany,
  buy,
  setBuy,
  start,
}: {
  company: string;
  setCompany: (id: string) => void;
  buy: boolean;
  setBuy: (v: boolean) => void;
  start: (s: string, b: string) => void;
}) {
  const rows = mappings.filter((m) => (buy ? m.buyer : m.seller) === company);
  const partner = (m: (typeof rows)[number]) => (buy ? m.seller : m.buyer);
  const partners = Array.from(new Set(rows.map(partner))).map((id) => {
    const services = rows.filter((m) => partner(m) === id);
    return {
      id,
      name: byId(id).name,
      count: services.length,
      categories: [...new Set(services.map((m) => m.category))],
      services,
    };
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SELL & BUY</p>
          <h1>Service network</h1>
        </div>
      </div>
      <section className="panel filters">
        <label>
          Company
          <select value={company} onChange={(e) => setCompany(e.target.value)}>
            {companies.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name} · {c.country}
              </option>
            ))}
          </select>
        </label>
        <label>
          Direction
          <select
            value={buy ? "buy" : "sell"}
            onChange={(e) => setBuy(e.target.value === "buy")}
          >
            <option value="sell">Sell to</option>
            <option value="buy">Buy from</option>
          </select>
        </label>
      </section>
      <RelationshipMap
        company={byId(company).name}
        buy={buy}
        partners={partners}
      />
      {partners.map((p) => (
        <section key={p.id} id={"pair-" + p.id} className="panel pair">
          <div className="panel-toolbar">
            <h2>{p.name}</h2>
            <button
              className="text-button"
              onClick={() => start(buy ? p.id : company, buy ? company : p.id)}
            >
              Check an invoice →
            </button>
          </div>
          {p.services.map((m) => (
            <article key={m.id} className="service-row">
              <div className="row-title">
                <strong>{m.title}</strong>
                <span className="badge">{m.category}</span>
              </div>
              <p>{buy ? m.expenses : m.sales}</p>
              <small>{m.rationale}</small>
            </article>
          ))}
        </section>
      ))}
    </>
  );
}

function SampleReport({
  record,
  review,
}: {
  record: Check;
  review: (d: Decision, n: string) => void;
}) {
  const r = record.report;
  const shares = percentages(r.lines.map((l) => l.amount));
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SAMPLE INVOICE CHECK</p>
          <h1>{money(r.total, r.currency)}</h1>
          <p>
            {r.seller} → {r.buyer}
          </p>
        </div>
        <ExportReport record={record} sample />
      </div>
      <div className="check-layout">
        <section className="panel detail-panel">
          <div className="row-title">
            <h2>Service compatibility</h2>
            <span className="badge">{findings[r.status]}</span>
          </div>
          {r.flags.map((f) => (
            <p key={f} className="notice danger">
              {f}
            </p>
          ))}
          {r.lines.map((l, i) => (
            <article key={l.id} className="service-row">
              <div className="row-title">
                <strong>{l.title}</strong>
                <span className="badge">{l.finding}</span>
                <strong className="push">
                  {money(l.amount, r.currency)} · {shares[i]}%
                </strong>
              </div>
              <p>{l.description}</p>
              <small>
                {l.rationale ??
                  "Evidence of the buyer’s business need is missing."}
              </small>
            </article>
          ))}
          <p>
            Sample mapping and allocation only. No billing history, pricing or
            compliance checks were performed.
          </p>
        </section>
        <aside className="panel detail-panel">
          {record.decision ? (
            <>
              <h2>{decisions[record.decision]}</h2>
              <p className="preserve">{record.note}</p>
            </>
          ) : (
            <form
              className="form-stack no-print"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (String(f.get("note")).trim().length < 5) {
                  e.currentTarget
                    .querySelector("textarea")
                    ?.setCustomValidity(
                      "Please enter at least five characters.",
                    );
                  e.currentTarget.reportValidity();
                  return;
                }
                review(
                  f.get("decision") as Decision,
                  String(f.get("note")).trim(),
                );
              }}
            >
              <h2>Record review</h2>
              <label>
                Decision
                <select name="decision" required defaultValue="">
                  <option value="" disabled>
                    Choose a decision
                  </option>
                  {r.status === "mapped" && (
                    <option value="reviewed">Mark as reviewed</option>
                  )}
                  <option value="needs_info">Request more information</option>
                  <option value="rejected">Reject</option>
                </select>
              </label>
              <label>
                Sample review note
                <textarea
                  name="note"
                  onInput={(e) => e.currentTarget.setCustomValidity("")}
                  rows={3}
                  required
                  minLength={5}
                  maxLength={500}
                  placeholder="Use fictional details only"
                />
              </label>
              <button className="button primary">Record decision</button>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
