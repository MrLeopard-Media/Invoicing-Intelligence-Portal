"use client";
import { useActionState } from "react";
import { review } from "@/app/workflow";
import { Feedback } from "./forms";
import {
  csvCell,
  percentages,
  decisions,
  findings,
  type Check,
} from "@/lib/portal";
export function Review({ id, clear }: { id: string; clear: boolean }) {
  const [state, action, pending] = useActionState(review.bind(null, id), {});
  return (
    <form action={action} className="form-stack">
      <h2>Record review</h2>
      <label>
        Decision
        <select name="decision" required defaultValue="">
          <option value="" disabled>
            Choose a decision
          </option>
          <option value="needs_info">Request more information</option>
          <option value="rejected">Reject</option>
          {clear && <option value="reviewed">Mark as reviewed</option>}
        </select>
      </label>
      <label>
        Review note
        <textarea
          name="note"
          required
          minLength={5}
          maxLength={2000}
          placeholder="Record supporting documents, concerns or follow-up."
          rows={4}
        />
      </label>
      <p>
        Decisions are final for this snapshot. Run a fresh check after changes.
      </p>
      <Feedback state={state} />
      <button className="button primary" disabled={pending}>
        Record decision
      </button>
    </form>
  );
}
export function ExportReport({
  record: c,
  sample = false,
}: {
  record: Check;
  sample?: boolean;
}) {
  function download() {
    const r = c.report,
      shares = percentages(r.lines.map((line) => line.amount));
    const rows = [
      [
        "Check",
        "Recorded UTC",
        "Seller",
        "Buyer",
        "Currency",
        "Total",
        "Mapping",
        "Flags",
        "Imported transactions in 365 days involving either company",
        "Outdated",
        "Review",
        "Review note",
        "Service",
        "Revision",
        "Description",
        "Amount",
        "Percent",
        "Finding",
        "Rationale",
      ],
      ...r.lines.map((l, i) => [
        sample ? "SAMPLE " + c.id : c.id,
        c.created_at,
        r.seller,
        r.buyer,
        r.currency,
        (r.total / 100).toFixed(2),
        findings[r.status],
        r.flags.join(" | "),
        String(r.history_count),
        String(c.stale),
        c.decision ? decisions[c.decision] : "Pending",
        c.note ?? "",
        l.title,
        String(l.version),
        l.description,
        (l.amount / 100).toFixed(2),
        shares[i],
        l.finding,
        l.rationale ?? "",
      ]),
    ];
    const blob = new Blob(
      ["\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (sample ? "sample-" : "") + "invoice-check-" + c.id + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="heading-actions no-print">
      <button className="button secondary" onClick={download}>
        Export CSV
      </button>
      <button className="button primary" onClick={() => window.print()}>
        Print / PDF
      </button>
    </div>
  );
}
