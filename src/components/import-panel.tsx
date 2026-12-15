"use client";
import { useState, useTransition } from "react";
import { columns, mapColumns, previewRows } from "@/lib/imports";
import { importCompanies } from "@/app/workflow";
export function ImportPanel({ existing }: { existing: string[] }) {
  const [rows, setRows] = useState<string[][]>([]),
    [mapping, setMapping] = useState<number[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [pending, start] = useTransition(),
    [request, setRequest] = useState("");
  const preview = previewRows(rows.slice(1), mapping, existing),
    valid = preview.filter((r) => !r.issue);
  async function load(file?: File) {
    setRows([]);
    setError("");
    if (!file) return;
    if (!/\.(csv|xlsx)$/i.test(file.name) || file.size > 750000)
      return setError("Use a CSV or XLSX file up to 750 KB.");
    setBusy(true);
    try {
      const input: unknown[][] = /\.xlsx$/i.test(file.name)
        ? await (await import("read-excel-file/browser")).readSheet(file)
        : (await import("csv-parse/browser/esm/sync")).parse(
            await file.text(),
            { bom: true, skip_empty_lines: true, max_record_size: 25000 },
          );
      if (
        input.length < 2 ||
        input.length > 201 ||
        input.some((row) => row.length > 40) ||
        JSON.stringify(input).length > 750000
      )
        throw Error();
      const clean = input.map((row) =>
        Array.from(row, (c) => String(c ?? "").trim()),
      );
      setRows(clean);
      setMapping(mapColumns(clean[0]));
      setRequest(crypto.randomUUID());
    } catch {
      setError(
        "Could not read this file. Use the template with headers, up to 200 rows and 40 columns. Check CSV quoting and workbook format.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="panel detail-panel">
        <h2>1 · Choose a file</h2>
        <p>
          Up to 200 companies, 750 KB. Keep registration numbers formatted as
          text to preserve leading zeros.{" "}
          <a className="text-link" href="/companies.csv" download>
            Download template
          </a>
        </p>
        <input
          aria-label="Company file"
          type="file"
          accept=".csv,.xlsx"
          disabled={pending || busy}
          onChange={(e) => load(e.target.files?.[0])}
        />
        {busy && <p role="status">Reading file…</p>}
      </section>
      {rows.length > 0 && (
        <>
          <section className="panel detail-panel">
            <h2>2 · Match columns</h2>
            <div className="form-grid work-form">
              {columns.map((col, i) => (
                <label key={col}>
                  {col.replaceAll("_", " ")}
                  {i < 5 ? " *" : ""}
                  <select
                    value={mapping[i]}
                    onChange={(e) => {
                      setMapping(
                        mapping.map((m, j) =>
                          j === i ? Number(e.target.value) : m,
                        ),
                      );
                      setRequest(crypto.randomUUID());
                    }}
                  >
                    <option value={-1}>Skip column</option>
                    {rows[0].map((h, j) => (
                      <option key={j} value={j}>
                        {h || "Column " + (j + 1)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </section>
          <section className="panel">
            <div className="panel-toolbar">
              <div>
                <h2>3 · Review rows</h2>
                <p>
                  {valid.length} ready · {preview.length - valid.length}{" "}
                  excluded
                </p>
              </div>
              <button
                className="button primary"
                disabled={!valid.length || pending}
                onClick={() => {
                  const profiles = valid.map((r) => r.profile);
                  if (
                    new TextEncoder().encode(JSON.stringify(profiles)).length >
                    700000
                  )
                    return setError("Use a smaller batch for these profiles.");
                  if (
                    window.confirm(
                      "Import " +
                        valid.length +
                        " valid companies and skip " +
                        (preview.length - valid.length) +
                        " invalid rows?",
                    )
                  )
                    start(async () => {
                      const result = await importCompanies(request, profiles);
                      if (result?.error) setError(result.error);
                    });
                }}
              >
                {pending ? "Importing…" : "Import valid rows"}
              </button>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Company</th>
                    <th>Registration</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((r) => (
                    <tr key={r.row}>
                      <td>{r.row}</td>
                      <td>
                        <details>
                          <summary>
                            {r.profile.legal_name || "Missing name"}
                          </summary>
                          {Object.entries(r.profile).map(([k, v]) => (
                            <p key={k}>
                              {k.replaceAll("_", " ")} · {v}
                            </p>
                          ))}
                        </details>
                      </td>
                      <td>
                        {r.profile.registration_jurisdiction}{" "}
                        {r.profile.registration_number}
                      </td>
                      <td className="wrap-cell">{r.issue || "Ready"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      {error && (
        <p role="alert" className="notice danger">
          {error}
        </p>
      )}
    </>
  );
}
