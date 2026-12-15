"use client";
import { useState } from "react";
import { extract, type Excerpt } from "@/lib/catalog";
export function Catalog({ onSelect }: { onSelect: (value: string) => void }) {
  const [parts, setParts] = useState<Excerpt[]>([]),
    [filename, setFilename] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [query, setQuery] = useState("");
  async function read(file?: File) {
    setParts([]);
    setQuery("");
    setError("");
    if (!file) return;
    setBusy(true);
    setFilename(file.name);
    try {
      setParts(await extract(file));
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setError(
        /^(No |Use |Select a |Choose a )/.test(message)
          ? message
          : "Could not read the catalog. Check the format, password protection and file size.",
      );
    } finally {
      setBusy(false);
    }
  }
  const matches = parts.filter((p) =>
    p.text.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <details className="catalog span-2">
      <summary>Use a catalog excerpt</summary>
      <p>
        Read a PDF, CSV or XLSX on this device. Select an excerpt to copy into
        the evidence field. The original file stays here.
      </p>
      <input
        type="file"
        aria-label="Service catalog"
        disabled={busy}
        accept=".pdf,.csv,.xlsx"
        onChange={(e) => read(e.target.files?.[0])}
      />
      {busy && <p role="status">Extracting text…</p>}
      {error && <p role="alert">{error}</p>}
      {parts.length > 0 && (
        <>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search extracted text"
            aria-label="Search extracted text"
          />
          <p>
            Showing {Math.min(matches.length, 15)} of {matches.length} matches.
            Check the excerpt before saving.
          </p>
          <div className="choices">
            {matches.slice(0, 15).map((p) => {
              const idx = Math.max(
                0,
                p.text.toLowerCase().indexOf(query.trim().toLowerCase()) - 180,
              );
              const excerpt = p.text.slice(idx, idx + 1200);
              return (
                <button
                  type="button"
                  key={p.locator}
                  onClick={() =>
                    onSelect(
                      (filename + " · " + p.locator + "\n" + excerpt).slice(
                        0,
                        1600,
                      ),
                    )
                  }
                >
                  <strong>{p.locator}</strong> · {excerpt}
                </button>
              );
            })}
          </div>
        </>
      )}
    </details>
  );
}
