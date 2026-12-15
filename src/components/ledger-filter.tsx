"use client";

import { useState, type ReactNode } from "react";

const filters = ["All", "Pending", "Exceptions"] as const;

// Keep the underlying reports on the server. Only rendered rows and their
// membership of each queue need to reach the browser.
export function LedgerFilter({
  children,
  states,
  header,
}: {
  children: ReactNode[];
  states: ("complete" | "pending" | "exception")[];
  header: ReactNode;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const visible = children.filter(
    (_, i) =>
      filter === "All" ||
      (filter === "Pending"
        ? states[i] !== "complete"
        : states[i] === "exception"),
  );
  return (
    <>
      <div
        className="ledger-filters"
        role="group"
        aria-label="Filter displayed checks"
      >
        {filters.map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={label === filter}
            onClick={() => setFilter(label)}
          >
            {label}
          </button>
        ))}
        <span role="status">
          {visible.length} of {states.length}
          <span className="sr-only"> displayed checks</span>
        </span>
      </div>
      {visible.length ? (
        <>
          {header}
          {visible}
        </>
      ) : (
        <div className="empty-state compact">
          {filter === "Pending"
            ? "No pending checks in this list."
            : "No pending checks with exceptions in this list."}
        </div>
      )}
    </>
  );
}
