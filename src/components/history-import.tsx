"use client";
import { useState, useTransition } from "react";
import { transaction } from "@/lib/history";
import { importHistory } from "@/app/workflow";
import { Feedback } from "./forms";
import type { FormState } from "@/lib/types";
export function BillingHistory({
  summary,
}: {
  summary: { count: number; first?: string; last?: string };
}) {
  const [rows, setRows] = useState<Record<string, string>[]>([]),
    [state, setState] = useState<FormState>({}),
    [pending, start] = useTransition();
  async function read(file?: File) {
    setState({});
    setRows([]);
    if (!file) return;
    try {
      if (file.size > 450000) throw Error();
      const data: Record<string, string>[] = (
        await import("csv-parse/browser/esm/sync")
      ).parse(await file.text(), {
        columns: true,
        bom: true,
        skip_empty_lines: true,
        trim: true,
      });
      if (!data.length || data.length > 500) throw Error();
      const invalid = data.findIndex(
        (row) => !transaction.safeParse(row).success,
      );
      if (invalid !== -1)
        return setState({
          error:
            "Check row " +
            (invalid + 2) +
            ". Use the template, YYYY-MM-DD dates, country codes, positive decimal amounts and supported currencies.",
        });
      setRows(data);
    } catch {
      setState({
        error:
          "Use a UTF-8 CSV up to 450 KB and 500 rows with the template headers.",
      });
    }
  }
  return (
    <details className="panel editor">
      <summary>Billing history · {summary.count} records</summary>
      <p>
        {summary.first
          ? "Imported dates from " +
            summary.first +
            " to " +
            summary.last +
            ". "
          : ""}
        Only include issued or paid invoices once. Use a unique reference and
        the same category as the service mapping.{" "}
        <a className="text-link" download href="/history.csv">
          Download template
        </a>
      </p>
      <input
        type="file"
        accept=".csv"
        disabled={pending}
        aria-label="Billing history CSV"
        onChange={(e) => read(e.target.files?.[0])}
      />
      {rows.length > 0 && (
        <>
          <div className="table-scroll choices">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Seller → Buyer</th>
                  <th>Category</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.reference}</td>
                    <td>{r.date}</td>
                    <td>
                      {r.seller_country} {r.seller_registration} →{" "}
                      {r.buyer_country} {r.buyer_registration}
                    </td>
                    <td>{r.category}</td>
                    <td>
                      {r.currency} {r.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            className="button primary"
            disabled={pending}
            onClick={() => {
              if (
                window.confirm(
                  "Import these historical invoices? They will affect future checks.",
                )
              )
                start(async () => {
                  const result = await importHistory(rows);
                  setState(result);
                  if (result.success) setRows([]);
                });
            }}
          >
            Import {rows.length} transactions
          </button>
        </>
      )}
      <Feedback state={state} />
    </details>
  );
}
