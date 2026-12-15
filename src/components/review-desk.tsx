import { LedgerFilter } from "./ledger-filter";
import { InvoiceRoute } from "./invoice-route";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Network,
  Upload,
} from "lucide-react";
import {
  decisions,
  findings,
  money,
  type Check,
  type Entity,
} from "@/lib/portal";

type SampleActions = {
  show: (id: string) => void;
  companies: () => void;
  history: () => void;
  network: (id: string) => void;
  mapped: () => void;
};

// The sample keeps all navigation in the current tab. Authenticated pages
// use real links so opening an individual check in a new tab still works.
function DeskLink({
  href,
  action,
  className,
  children,
}: {
  href: string;
  action?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return action ? (
    <a
      className={className}
      href="#main"
      onClick={(event) => {
        event.preventDefault();
        action();
      }}
    >
      {children}
    </a>
  ) : (
    <Link className={className} href={href}>
      {children}
    </Link>
  );
}

const recordedDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function checkStatus({ decision, stale, report }: Check) {
  if (decision) {
    const tones = { reviewed: "green", rejected: "red", needs_info: "amber" };
    return { label: decisions[decision], tone: tones[decision] };
  }
  if (stale) return { label: "Outdated", tone: "amber" };
  const tones = { mapped: "blue", blocked: "red", exceptions: "amber" };
  return { label: findings[report.status], tone: tones[report.status] };
}

function flaggedForReview(c: Check) {
  return c.stale || c.report.status !== "mapped";
}

export function CheckLedger({
  rows,
  show,
}: {
  rows: Check[];
  show?: SampleActions["show"];
}) {
  return (
    <div className="ledger">
      <LedgerFilter
        states={rows.map((c) =>
          c.decision
            ? "complete"
            : flaggedForReview(c)
              ? "exception"
              : "pending",
        )}
        header={
          <div className="ledger-head" aria-hidden="true">
            <span>
              Seller <ArrowRight /> Buyer
            </span>
            <span>Status</span>
            <span>Amount</span>
          </div>
        }
      >
        {rows.map((c) => {
          const { label, tone } = checkStatus(c);
          return (
            <DeskLink
              key={c.id}
              href={"/checks/" + c.id}
              action={show && (() => show(c.id))}
            >
              <span className="route">
                <span>
                  <span className="sr-only">Seller </span>
                  {c.report.seller}
                </span>
                <span>
                  <span className="sr-only">Buyer </span>
                  {c.report.buyer}
                </span>
              </span>
              <span className={"badge result " + tone}>{label}</span>
              <span className="amount">
                {money(c.report.total, c.report.currency)}
                <time dateTime={c.created_at}>
                  {recordedDate.format(new Date(c.created_at))}
                </time>
              </span>
              <ChevronRight />
            </DeskLink>
          );
        })}
      </LedgerFilter>
    </div>
  );
}

function DeskSummary({
  companies,
  records,
}: {
  companies: number;
  records: Check[];
}) {
  const pending = records.filter((c) => !c.decision);
  const flagged = pending.filter(flaggedForReview).length;
  const mapped = pending.length - flagged;
  const share = pending.length ? (mapped / pending.length) * 100 : 0;
  const gap =
    mapped && flagged ? Math.min(1.25, share / 2, (100 - share) / 2) : 0;
  return (
    <section className="panel desk-summary" aria-label="Review summary">
      <svg
        aria-hidden="true"
        className="ledger-engraving"
        fill="none"
        preserveAspectRatio="none"
        viewBox="0 0 900 40"
      >
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            stroke={i < 7 ? "var(--blue)" : "var(--teal)"}
            strokeWidth=".75"
            d={`M0 ${8 + i * 2.7} C170 ${65 - 3 * i} 245 ${-18 + i * 5} 450 ${23 + i} S730 ${58 - i * 5} 900 ${2 + i * 3}`}
          />
        ))}
      </svg>
      <dl>
        <div>
          <dt>Active companies</dt>
          <dd>{companies}</dd>
        </div>
        <div>
          <dt>Checks</dt>
          <dd>{records.length}</dd>
        </div>
        <div>
          <dt>Pending review</dt>
          <dd>{pending.length}</dd>
        </div>
      </dl>
      <div className="breakdown">
        <svg
          viewBox="0 0 100 100"
          fill="none"
          strokeWidth="13"
          aria-hidden="true"
        >
          <g transform="rotate(-90 50 50)">
            {!pending.length && (
              <circle cx="50" cy="50" r="42" stroke="var(--line)" />
            )}
            {!!mapped && (
              <circle
                cx="50"
                cy="50"
                r="42"
                pathLength="100"
                stroke="var(--blue)"
                strokeDasharray={`${share - gap} 100`}
              />
            )}
            {!!flagged && (
              <circle
                cx="50"
                cy="50"
                r="42"
                pathLength="100"
                stroke="var(--flag)"
                strokeDasharray={`${100 - share - gap} 100`}
                strokeDashoffset={-share}
              />
            )}
          </g>
        </svg>
        <div>
          <strong>Pending checks</strong>
          <span>
            Mapped <b>{mapped}</b>
          </span>
          <span>
            With exceptions <b>{flagged}</b>
          </span>
        </div>
      </div>
    </section>
  );
}

export function ReviewDesk({
  companies,
  records,
  admin,
  newButton,
  sample,
  canCheck = true,
}: {
  companies: Entity[];
  records: Check[];
  admin: boolean;
  newButton: ReactNode;
  sample?: SampleActions;
  canCheck?: boolean;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Invoice review desk</h1>
          <p>
            {records.length
              ? `Summary of the latest ${records.length} ${records.length === 1 ? "check" : "checks"} across your companies`
              : "Review service matches and exceptions before invoicing"}
          </p>
        </div>
        {newButton}
      </div>
      <DeskSummary companies={companies.length} records={records} />
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-toolbar">
            <h2>Recent checks</h2>
            <DeskLink
              href="/checks"
              className="text-link"
              action={sample?.history}
            >
              View history <ArrowRight />
            </DeskLink>
          </div>
          {records.length ? (
            <CheckLedger rows={records.slice(0, 7)} show={sample?.show} />
          ) : (
            <div className="empty-state onboarding">
              <InvoiceRoute />
              <h3>No invoice checks yet</h3>
              <p>
                {!canCheck
                  ? admin
                    ? "Add a seller and buyer, then map the services they trade."
                    : "Ask your administrator for company access before starting a check."
                  : "Choose a seller and buyer, then compare invoice lines with their mapped services."}
              </p>
              {!canCheck && admin ? (
                <Link className="text-link" href="/companies/new">
                  Add a company <ArrowRight />
                </Link>
              ) : (
                <Link className="text-link" href="/services">
                  Open service network <ArrowRight />
                </Link>
              )}
            </div>
          )}
        </section>
        <aside>
          <section className="panel desk-links">
            <h2>Quick actions</h2>
            <DeskLink
              href="/services"
              action={sample && (() => sample.network(companies[0].id))}
            >
              <Network />
              Find a service
              <ArrowUpRight />
            </DeskLink>
            <DeskLink href="/companies" action={sample?.companies}>
              <Building2 />
              Browse companies
              <ArrowUpRight />
            </DeskLink>
            {sample ? (
              <DeskLink href="/checks/new" action={sample.mapped}>
                <ClipboardCheck />
                Try a mapped pair
                <ArrowUpRight />
              </DeskLink>
            ) : (
              admin && (
                <Link href="/companies/import">
                  <Upload />
                  Import companies
                  <ArrowUpRight />
                </Link>
              )
            )}
          </section>
          <section className="panel shortcuts">
            <div className="panel-toolbar">
              <h2>Company shortcuts</h2>
            </div>
            {companies.slice(0, 5).map((c) => (
              <DeskLink
                key={c.id}
                href={"/services?company=" + c.id}
                action={sample && (() => sample.network(c.id))}
              >
                <span className="company-logo">{c.country}</span>
                <span className="grow">
                  {c.name}
                  <span className="sr-only"> service network</span>
                </span>
                <ChevronRight />
              </DeskLink>
            ))}
            {!companies.length && (
              <p className="empty-state compact">
                {admin
                  ? "Companies will appear here once you add them."
                  : "Ask an administrator for company access."}
              </p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
