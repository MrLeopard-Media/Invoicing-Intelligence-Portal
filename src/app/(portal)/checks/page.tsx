import Link from "next/link";
import { Plus, ClipboardCheck } from "lucide-react";
import { checks } from "@/lib/queries";
import { money, findings, decisions } from "@/lib/portal";
export default async function Checks({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Math.max(
      1,
      Math.min(100000, parseInt((await searchParams).page ?? "1") || 1),
    ),
    rows = await checks(null, page);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Invoice checks</h1>
          <p>Review proposed transactions and their saved evidence.</p>
        </div>
        <Link href="/checks/new" className="button primary">
          <Plus size={16} />
          New invoice check
        </Link>
      </div>
      <section className="panel">
        {!rows.length ? (
          <div className="empty-state">
            <ClipboardCheck size={32} />
            <h2>No checks on this page</h2>
            <p>Run a check to save a transaction for review.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="stacked-table">
              <thead>
                <tr>
                  <th>Seller → Buyer</th>
                  <th className="numeric">Total</th>
                  <th>Mapping</th>
                  <th>Review</th>
                  <th>Recorded</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Seller → Buyer">
                      <Link className="text-link" href={"/checks/" + c.id}>
                        {c.report.seller} → {c.report.buyer}
                      </Link>
                    </td>
                    <td data-label="Total" className="numeric">
                      {money(c.report.total, c.report.currency)}
                    </td>
                    <td data-label="Mapping">
                      {findings[c.report.status]}
                      {c.stale ? " · Outdated" : ""}
                    </td>
                    <td data-label="Review">
                      <span className="badge">
                        {c.decision ? decisions[c.decision] : "Pending"}
                      </span>
                    </td>
                    <td data-label="Recorded">{c.created_at.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="table-footer">
          {page > 1 ? (
            <Link href={"/checks?page=" + (page - 1)}>← Previous</Link>
          ) : (
            <span />
          )}
          Page {page}
          {rows.length === 25 ? (
            <Link href={"/checks?page=" + (page + 1)}>Next →</Link>
          ) : (
            <span />
          )}
        </div>
      </section>
    </>
  );
}
