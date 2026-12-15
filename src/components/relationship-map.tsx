"use client";
import { useState } from "react";
import { Network, Table2 } from "lucide-react";

type Partner = {
  id: string;
  name: string;
  count: number;
  categories: string[];
};

export function RelationshipMap({
  company,
  buy,
  partners,
}: {
  company: string;
  buy: boolean;
  partners: Partner[];
}) {
  const [table, setTable] = useState(false);
  const [page, setPage] = useState(0);
  const size = 6;
  const shown = partners.slice(page * size, page * size + size);
  return (
    <section className="panel" aria-label="Service relationships">
      <div className="panel-toolbar">
        <div>
          <h2>
            {buy ? "Suppliers" : "Buyers"} · {partners.length}
          </h2>
          <p>Choose a company to see its service descriptions.</p>
        </div>
        <button
          type="button"
          className="button secondary"
          onClick={() => setTable(!table)}
        >
          {table ? <Network size={16} /> : <Table2 size={16} />}
          {table ? "View map" : "View table"}
        </button>
      </div>
      {table ? (
        <div className="table-scroll">
          <table
            className="stacked-table"
            aria-label="Filtered service relationships"
          >
            <thead>
              <tr>
                <th>Seller</th>
                <th>Buyer</th>
                <th>Categories</th>
                <th>Services</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td data-label="Seller">{buy ? p.name : company}</td>
                  <td data-label="Buyer">{buy ? company : p.name}</td>
                  <td data-label="Categories">{p.categories.join(", ")}</td>
                  <td data-label="Services">
                    <a href={"#pair-" + p.id} className="text-link">
                      View {p.count}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relationship-map">
          <div className="map-root">
            <Network size={21} />
            <strong>{company}</strong>
            <small>{buy ? "Buys from" : "Sells to"}</small>
          </div>
          <svg
            aria-hidden="true"
            viewBox={"0 0 100 " + shown.length * 68}
            preserveAspectRatio="none"
          >
            {shown.map((p, i) => {
              const y = (i + 0.5) * 68;
              const mid = shown.length * 34;
              return (
                <g key={p.id}>
                  <path
                    d={`M 1 ${mid} C 55 ${mid} 45 ${y} 99 ${y}`}
                    fill="none"
                    stroke="var(--blue)"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={
                      buy
                        ? `M 0 ${mid} l 9 -5 v 10 z`
                        : `M 100 ${y} l -9 -5 v 10 z`
                    }
                    fill="var(--blue)"
                  />
                </g>
              );
            })}
          </svg>
          <div className="network-nodes">
            {shown.map((p) => (
              <a key={p.id} href={"#pair-" + p.id} title={p.name}>
                <strong>{p.name}</strong>
                <small>
                  {p.count} {p.count === 1 ? "service" : "services"} ·{" "}
                  {p.categories.join(", ")}
                </small>
              </a>
            ))}
          </div>
        </div>
      )}
      {partners.length > size && (
        <div className="panel-toolbar">
          <button
            className="button secondary"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span aria-live="polite">
            {page * size + 1}–{page * size + shown.length} of {partners.length}
          </span>
          <button
            className="button secondary"
            disabled={(page + 1) * size >= partners.length}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
