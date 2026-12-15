export type Excerpt = { locator: string; text: string };
export async function extract(file: File): Promise<Excerpt[]> {
  const parts: Excerpt[] = [];
  if (!file.size || file.size > 5_000_000)
    throw Error("Choose a non-empty file up to 5 MB.");
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const task = pdf.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      isOffscreenCanvasSupported: false,
      useSystemFonts: false,
      disableFontFace: true,
    });
    try {
      const doc = await task.promise;
      if (doc.numPages > 50) throw Error("Select a PDF with at most 50 pages.");
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const { items } = await page.getTextContent();
        const text = items
          .map((i) => ("str" in i ? i.str : ""))
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (text)
          parts.push({ locator: "page " + n, text: text.slice(0, 16000) });
        page.cleanup();
      }
    } finally {
      await task.destroy();
    }
    if (!parts.length)
      throw Error(
        "No selectable text was found. Run OCR on this PDF or enter the evidence manually.",
      );
  } else if (/\.(csv|xlsx)$/i.test(file.name)) {
    if (file.size > 750000) throw Error("Use a spreadsheet under 750 KB.");
    const rows: unknown[][] = /\.csv$/i.test(file.name)
      ? (await import("csv-parse/browser/esm/sync")).parse(await file.text(), {
          bom: true,
          relax_column_count: true,
          max_record_size: 20000,
        })
      : await (await import("read-excel-file/browser")).readSheet(file);
    if (rows.length > 2000) throw Error("Use at most 2,000 rows per catalog.");
    rows.forEach((row, i) => {
      const text = row
        .map((c) => String(c ?? "").trim())
        .filter(Boolean)
        .join(" · ");
      if (text)
        parts.push({ locator: "row " + (i + 1), text: text.slice(0, 16000) });
    });
  } else throw Error("Use a CSV, XLSX or PDF catalog.");
  if (!parts.length) throw Error("No readable catalog entries.");
  return parts;
}
