import test from "node:test";
import assert from "node:assert/strict";
import {
  cents,
  splitAmount,
  percentages,
  csvCell,
  checkInput,
} from "../src/lib/portal";
import { previewRows, mapColumns } from "../src/lib/imports";
import { randomUUID } from "node:crypto";
test("currency entry rejects rounding, exponents and negative amounts", () => {
  assert.equal(cents("0.01"), 1);
  assert.equal(cents("129.1"), 12910);
  for (const invalid of [
    "1.119",
    "-90",
    "1e5",
    "Infinity",
    "0.0001",
    "3000000000000",
  ])
    assert.equal(cents(invalid), 0);
});
test("allocations preserve every minor unit and 100% across uneven and large totals", () => {
  assert.deepEqual(splitAmount(1001, 3), [334, 334, 333]);
  assert.deepEqual(percentages([1, 1, 1]), ["33.34", "33.33", "33.33"]);
  for (let n = 1; n <= 10; n++) {
    const total = 99999999999999;
    const parts = splitAmount(total, n);
    assert.equal(
      parts.reduce((a, b) => a + b, 0),
      total,
    );
    assert.equal(
      percentages(parts).reduce((a, b) => a + cents(b), 0),
      10000,
    );
  }
});
test("duplicate selections, mismatched totals and self-billing cannot be submitted", () => {
  const line = { id: randomUUID(), version: 1, amount: 150 },
    input = {
      seller: randomUUID(),
      buyer: randomUUID(),
      currency: "EUR",
      total: 150,
      lines: [line],
    };
  assert(checkInput.safeParse(input).success);
  for (const change of [
    { buyer: input.seller },
    { total: 152 },
    { lines: [line, line], total: 300 },
  ])
    assert(!checkInput.safeParse({ ...input, ...change }).success);
});
test("import preview handles reordered headers, normalization, duplicate and invalid rows", () => {
  const mapping = mapColumns([
    "Country",
    "Name",
    "Reg No",
    "Address",
    "Activities",
  ]);
  const row = ["cy", "A", "HE 123", "Test Street", "Services"];
  const result = previewRows(
    [
      row,
      ["CY", "B", "he123", "Address", "Services"],
      ["CY", "C", "2", "", "Sales"],
    ],
    mapping,
    [],
  );
  assert.equal(result[0].issue, "");
  assert.match(result[1].issue, /Duplicate/);
  assert.match(result[2].issue, /address/);
  assert.match(previewRows([row], mapping, ["CY:HE123"])[0].issue, /Duplicate/);
});
test("spreadsheet exports escape formulas, quotes and multiline content", () => {
  assert.equal(csvCell("  =1+1"), '"\'  =1+1"');
  assert.equal(csvCell('a"b\nc'), '"a""b\nc"');
});
import { parseSuggestion, suggestionRequest } from "../src/lib/suggestions";
test("AI assistance requires an exact source quote, evidence and a strict schema", () => {
  const answer = {
    supported: true,
    title: "Integration",
    category: "Technical",
    sales: "Configure reports",
    expenses: "Reporting setup",
    rationale: "Check scope",
    quote: "Reporting services",
  };
  const source = "Catalog 4. Reporting services";
  assert.equal(
    parseSuggestion(JSON.stringify(answer), source)?.title,
    "Integration",
  );
  assert.equal(
    parseSuggestion(JSON.stringify(answer), "Unrelated source"),
    null,
  );
  assert.equal(
    parseSuggestion(JSON.stringify({ ...answer, supported: false }), source),
    null,
  );
  assert.throws(() =>
    parseSuggestion(JSON.stringify({ ...answer, approval: true }), source),
  );
  assert(
    suggestionRequest("Seller", "Buyer", source).generationConfig
      .responseJsonSchema,
  );
});
