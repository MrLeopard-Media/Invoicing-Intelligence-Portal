import { demoMode } from "@/lib/config";
import Link from "next/link";
import { RelationshipMap } from "@/components/relationship-map";
import { LockKeyhole, Plus, Network } from "lucide-react";
import { requireContext } from "@/lib/auth";
import { directory, services } from "@/lib/queries";
import { ServiceEditor } from "@/components/service-editor";
export default async function Services({
  searchParams,
}: {
  searchParams: Promise<{
    company?: string;
    direction?: string;
    q?: string;
    saved?: string;
    filter?: string;
  }>;
}) {
  const [p, ctx, entities] = await Promise.all([
    searchParams,
    requireContext(),
    directory(),
  ]);
  const own = entities.filter((e) => e.assigned),
    focus = own.find((e) => e.id === p.company) ?? own[0],
    buy = p.direction === "buy",
    admin = ctx.member.role === "admin";
  if (!focus)
    return (
      <div className="panel empty-state">
        <Network />
        <h1>Service network</h1>
        <p>
          {admin
            ? "Add companies before mapping services."
            : "Ask an administrator to assign a company."}
        </p>
        <Link className="button secondary" href="/companies">
          Companies
        </Link>
      </div>
    );
  const rows = await services(focus.id, buy),
    names = new Map(entities.map((e) => [e.id, e.name]));
  const partner = (v: (typeof rows)[number]) =>
    names.get(buy ? v.seller : v.buyer) ?? "Unavailable";
  const q = typeof p.q === "string" ? p.q.trim().toLowerCase() : "";
  const relevant = rows.filter(
    (v) =>
      [v.title, v.category, partner(v), buy ? v.expenses : v.sales]
        .join(" ")
        .toLowerCase()
        .includes(q) &&
      (p.filter === "attention"
        ? v.stale || v.state !== "active"
        : p.filter === "all" && admin
          ? true
          : v.state === "active" && !v.stale),
  );
  const grouped = new Map<string, typeof relevant>();
  for (const v of relevant) {
    const id = buy ? v.seller : v.buyer;
    const bucket = grouped.get(id) ?? [];
    bucket.push(v);
    grouped.set(id, bucket);
  }
  const groups = Array.from(grouped.keys());
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SELL & BUY</p>
          <h1>Service network</h1>
          <p>
            Find a counterparty and the description that applies to this
            direction.
          </p>
        </div>
        <Link
          href={"/checks/new?seller=" + focus.id}
          className="button primary"
        >
          New invoice check
        </Link>
      </div>
      {p.saved === "1" && (
        <p role="status" className="notice success">
          Mapping saved. See “All records” for blocked or retired services.
        </p>
      )}
      {admin && entities.length > 1 && (
        <details className="panel editor">
          <summary>
            <Plus size={17} />
            Add a mapping
          </summary>
          <ServiceEditor
            key={focus.id}
            company={focus.id}
            entities={entities}
            assist={
              !demoMode() &&
              !!process.env.GEMINI_API_KEY &&
              !!process.env.GEMINI_MODEL
            }
          />
        </details>
      )}
      <form
        className="panel filters"
        action="/services"
        key={JSON.stringify([focus.id, buy, q, p.filter])}
      >
        <label>
          Company
          <select name="company" defaultValue={focus.id}>
            {own.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} · {e.country}
              </option>
            ))}
          </select>
        </label>
        <label>
          Direction
          <select name="direction" defaultValue={buy ? "buy" : "sell"}>
            <option value="sell">Sell to</option>
            <option value="buy">Buy from</option>
          </select>
        </label>
        <label>
          Show
          <select name="filter" defaultValue={p.filter}>
            <option value="active">Current</option>
            <option value="attention">Needs attention</option>
            {admin && <option value="all">All records</option>}
          </select>
        </label>
        <label>
          Search
          <input name="q" placeholder="Service or company" defaultValue={q} />
        </label>
        <button className="button secondary">Apply</button>
      </form>
      {groups.length > 0 && (
        <RelationshipMap
          key={JSON.stringify([focus.id, buy, q, p.filter, groups])}
          company={focus.name}
          buy={buy}
          partners={groups.map((id) => ({
            id,
            name: names.get(id) ?? "Unavailable",
            count: grouped.get(id)!.length,
            categories: [...new Set(grouped.get(id)!.map((v) => v.category))],
          }))}
        />
      )}
      {groups.length === 0 && (
        <div className="panel empty-state">
          <Network size={32} />
          <h2>No matching services</h2>
          <p>
            Try another direction or filter.
            {admin ? " Add a mapping to record both descriptions." : ""}
          </p>
        </div>
      )}
      {groups.map((id) => (
        <section className="panel pair" key={id} id={"pair-" + id}>
          <div className="panel-toolbar">
            <h2>{names.get(id)}</h2>
            {!buy && (
              <Link
                className="text-link"
                href={"/checks/new?seller=" + focus.id + "&buyer=" + id}
              >
                Check an invoice →
              </Link>
            )}
          </div>
          {grouped.get(id)!.map((v) => (
            <article key={v.id} className="service-row">
              <div className="row-title">
                <strong>{v.title}</strong>
                <span className="badge">{v.category}</span>
                <span
                  className={
                    "badge " +
                    (v.stale || v.state !== "active" ? "gray" : "green")
                  }
                >
                  {v.stale ? "Profile changed" : v.state}
                </span>
                {v.locked && <LockKeyhole size={15} />}
              </div>
              <p className="preserve">{buy ? v.expenses : v.sales}</p>
              <small>{v.rationale}</small>
              {admin && (
                <>
                  <p className="muted small">Source · {v.evidence}</p>
                  <details className="editor">
                    <summary>
                      {v.locked ? "Unlock" : "Review or edit"} · Revision{" "}
                      {v.version}
                    </summary>
                    <ServiceEditor
                      key={v.version}
                      company={focus.id}
                      entities={entities.filter(
                        (e) => e.id === v.seller || e.id === v.buyer,
                      )}
                      service={v}
                    />
                  </details>
                </>
              )}
            </article>
          ))}
        </section>
      ))}
    </>
  );
}
