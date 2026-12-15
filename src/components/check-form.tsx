"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useTransition, useRef } from "react";
import { ArrowRight, CheckCircle2, TriangleAlert } from "lucide-react";
import {
  cents,
  currencies,
  money,
  splitAmount,
  type Entity,
  type Service,
} from "@/lib/portal";
import { submitCheck } from "@/app/workflow";
type Item = Pick<
  Service,
  | "id"
  | "title"
  | "category"
  | "buyer"
  | "stale"
  | "state"
  | "version"
  | "sales"
>;
export function CheckForm({
  entities,
  seller,
  buyer: initial,
  items,
  sample,
}: {
  sample?: {
    onSeller: (id: string) => void;
    onCheck: (input: unknown) => void;
  };
  entities: Entity[];
  seller: string;
  buyer?: string;
  items: Item[];
}) {
  const router = useRouter(),
    others = entities.filter((e) => e.id !== seller);
  const [buyer, setBuyer] = useState(
    others.some((e) => e.id === initial) ? initial! : "",
  );
  const [currency, setCurrency] = useState("EUR"),
    [total, setTotal] = useState(""),
    [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>({}),
    [error, setError] = useState("");
  const [pending, start] = useTransition(),
    request = useRef<{ hash: string; id: string } | null>(null);
  const lines = items.filter((i) => Object.hasOwn(selected, i.id)),
    amount = cents(total);
  const allocated = lines.reduce((s, i) => s + cents(selected[i.id]), 0);
  function split(list: Item[]) {
    const parts = list.length ? splitAmount(amount, list.length) : [];
    setSelected(
      Object.fromEntries(
        list.map((i, j) => [i.id, amount ? (parts[j] / 100).toFixed(2) : ""]),
      ),
    );
  }
  const finding = (i: Item) =>
    i.state === "blocked"
      ? "Blocked"
      : i.buyer !== buyer
        ? "Unmapped"
        : i.stale
          ? "Profile changed"
          : "Mapped";
  const visible = items
    .filter((i) =>
      (i.title + " " + i.category + " " + i.sales)
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .sort((a, b) => Number(b.buyer === buyer) - Number(a.buyer === buyer));
  const valid =
    buyer &&
    amount > 0 &&
    lines.length > 0 &&
    allocated === amount &&
    lines.every((i) => cents(selected[i.id]) > 0);
  function submit() {
    const input = {
      seller,
      buyer,
      currency,
      total: amount,
      lines: lines.map((i) => ({
        id: i.id,
        version: i.version,
        amount: cents(selected[i.id]),
      })),
    };
    if (sample) {
      sample.onCheck(input);
      return;
    }
    const hash = JSON.stringify(input);
    if (request.current?.hash !== hash)
      request.current = { hash, id: crypto.randomUUID() };
    const id = request.current.id;
    start(async () => {
      const result = await submitCheck(id, input);
      if (result?.error) setError(result.error);
    });
  }
  return (
    <div className="check-layout">
      <div>
        <section className="panel detail-panel">
          <h2>1 · Transaction details</h2>
          <div className="form-grid work-form">
            <label>
              Seller
              <select
                value={seller}
                disabled={pending}
                onChange={(e) =>
                  sample
                    ? sample.onSeller(e.target.value)
                    : router.push("/checks/new?seller=" + e.target.value)
                }
              >
                {entities
                  .filter((e) => e.assigned)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} · {e.country}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Buyer
              <select
                value={buyer}
                onChange={(e) => {
                  setBuyer(e.target.value);
                  setSelected({});
                  setError("");
                }}
              >
                <option value="">Choose a buyer</option>
                {others.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} · {e.country}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Invoice total
              <input
                inputMode="decimal"
                placeholder="0.00"
                maxLength={15}
                value={total}
                onChange={(e) => setTotal(e.target.value)}
              />
              {total && !amount && (
                <small className="field-error">
                  Enter a positive amount with up to two decimal places.
                </small>
              )}
            </label>
            <label>
              Currency
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {currencies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
        </section>
        <section className="panel detail-panel">
          <h2>2 · Sales descriptions</h2>
          <p>
            Select up to ten services. Unmapped items require additional
            evidence.
          </p>
          {!items.length ? (
            <Link className="text-link" href={"/services?company=" + seller}>
              No sales descriptions yet. Open service network →
            </Link>
          ) : !buyer ? (
            <p className="notice">
              Choose the buyer to check service compatibility.
            </p>
          ) : (
            <>
              <input
                aria-label="Filter services"
                placeholder="Search by title, wording or category"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="choices">
                {visible.map((i) => (
                  <label key={i.id} className="service-choice">
                    <input
                      type="checkbox"
                      checked={Object.hasOwn(selected, i.id)}
                      disabled={
                        lines.length === 10 && !Object.hasOwn(selected, i.id)
                      }
                      onChange={(e) => {
                        if (e.target.checked)
                          setSelected({
                            ...selected,
                            [i.id]:
                              lines.length || !amount
                                ? ""
                                : (amount / 100).toFixed(2),
                          });
                        else {
                          const next = { ...selected };
                          delete next[i.id];
                          setSelected(next);
                        }
                      }}
                    />
                    <span>
                      <strong>{i.title}</strong>
                      <small>{i.sales}</small>
                    </span>
                    <span
                      className={
                        "badge " + (finding(i) === "Mapped" ? "green" : "gray")
                      }
                    >
                      {finding(i)}
                    </span>
                  </label>
                ))}
                {!visible.length && <p>No matching descriptions.</p>}
              </div>
            </>
          )}
        </section>
      </div>
      <aside className="panel detail-panel allocation">
        <h2>3 · Allocate the amount</h2>
        <p>
          Enter the agreed amount for each service or start with an equal split.
        </p>
        {lines.map((i) => (
          <label key={i.id}>
            {i.title}
            <input
              aria-label={"Amount for " + i.title}
              inputMode="decimal"
              value={selected[i.id]}
              onChange={(e) =>
                setSelected({ ...selected, [i.id]: e.target.value })
              }
            />
          </label>
        ))}
        {lines.length > 0 && (
          <button
            className="text-button"
            onClick={() => split(lines)}
            disabled={amount < lines.length}
          >
            Split equally
          </button>
        )}
        <div className="balance">
          <span>Allocated</span>
          <strong>{money(allocated, currency)}</strong>
          <span>Remaining</span>
          <strong>{money(amount - allocated, currency)}</strong>
        </div>
        {lines.length > 0 && (
          <p className="row-title">
            {lines.every((i) => finding(i) === "Mapped") ? (
              <>
                <CheckCircle2 size={16} />
                Mapped services selected
              </>
            ) : (
              <>
                <TriangleAlert size={16} />
                Review flagged services
              </>
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="notice danger">
            {error}
          </p>
        )}
        <button
          disabled={!valid || pending}
          className="button primary full"
          onClick={submit}
        >
          {pending ? "Checking…" : "Run & save check"}
          <ArrowRight size={17} />
        </button>
        <p className="small muted">
          {sample
            ? "Saved only until this page is refreshed."
            : "Saves a review record."}{" "}
          No invoice is issued.
        </p>
      </aside>
    </div>
  );
}
