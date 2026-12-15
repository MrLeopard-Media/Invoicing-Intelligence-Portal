import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireContext } from "@/lib/auth";
import { checks } from "@/lib/queries";
import { money, percentages, findings, decisions } from "@/lib/portal";
import { Review, ExportReport } from "@/components/report";
export default async function Report({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [ctx, [c]] = await Promise.all([requireContext(), checks(id)]);
  if (!c) notFound();
  const r = c.report,
    shares = percentages(r.lines.map((l) => l.amount));
  return (
    <>
      <Link className="text-link no-print" href="/checks">
        ← Check history
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">INVOICE CHECK · {id.slice(0, 8)}</p>
          <h1>{money(r.total, r.currency)}</h1>
          <p>
            {r.seller} ({r.seller_country}, v{r.seller_version}) → {r.buyer} (
            {r.buyer_country}, v{r.buyer_version})
          </p>
          <small>Recorded {new Date(c.created_at).toUTCString()}</small>
        </div>
        <ExportReport record={c} />
      </div>
      <div className="check-layout">
        <div>
          <section className="panel detail-panel">
            <div className="row-title">
              <h2>Service compatibility</h2>
              <span className="badge">{findings[r.status]}</span>
            </div>
            {c.stale && (
              <p className="notice danger">
                A profile, mapping or billing record changed. Run a new check
                before relying on this result.
              </p>
            )}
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
                    "Provide evidence of this buyer’s business need."}{" "}
                  · Revision {l.version}
                </small>
              </article>
            ))}
          </section>
          <section className="panel detail-panel">
            <h2>Evidence still required</h2>
            <dl>
              <dt>Legal</dt>
              <dd>
                Confirm the agreement, registered activities and rules for{" "}
                {r.seller_country} and {r.buyer_country} with the designated
                reviewer.
              </dd>
              <dt>Accounting</dt>
              <dd>
                The line amounts balance. Verify the price, tax treatment and
                proof of delivery against supporting records.
              </dd>
              <dt>Banking</dt>
              <dd>
                {r.history_count
                  ? r.history_count +
                    " imported transactions involving these companies were available in the prior 365 days. The check looks for same-category return paths up to three historical links."
                  : "No imported transactions involving these companies in the previous 365 days."}{" "}
                Missing records can hide reciprocal billing. Verify coverage
                with finance.
              </dd>
            </dl>
            <p>
              This check covers recorded service mappings, available billing
              history and arithmetic. It does not establish compliance or
              authorize payment.
            </p>
          </section>
        </div>
        <aside>
          <section className="panel detail-panel">
            <h2>{c.decision ? decisions[c.decision] : "Pending review"}</h2>
            {c.note ? (
              <>
                <p className="preserve">{c.note}</p>
                <small>{new Date(c.reviewed_at!).toUTCString()}</small>
              </>
            ) : (
              <p>
                {r.status === "mapped" && !c.stale
                  ? "A reviewer must verify the evidence."
                  : "Resolve exceptions and submit a new check before marking it reviewed."}
              </p>
            )}
          </section>
          {ctx.member.role === "admin" && !c.decision && (
            <section className="panel detail-panel no-print">
              <Review id={id} clear={r.status === "mapped" && !c.stale} />
            </section>
          )}
          <Link
            href={"/checks/new?seller=" + c.seller + "&buyer=" + c.buyer}
            className="text-link no-print"
          >
            New check for this pair →
          </Link>
        </aside>
      </div>
    </>
  );
}
