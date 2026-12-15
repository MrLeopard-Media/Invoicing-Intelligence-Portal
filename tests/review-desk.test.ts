import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReviewDesk } from "../src/components/review-desk";
import { initialChecks, companies } from "../src/lib/sample";
import type { Check } from "../src/lib/portal";

function renderDesk(records: Check[], admin = false) {
  return renderToStaticMarkup(
    createElement(ReviewDesk, {
      companies: records.length ? companies : [],
      records,
      admin,
      canCheck: !!records.length,
      newButton: null,
    }),
  );
}

test("empty desk distinguishes administrator onboarding from member access", () => {
  const member = renderDesk([]);
  assert.match(member, /Ask your administrator/);
  assert.doesNotMatch(member, /Import companies|NaN|Infinity/);
  const admin = renderDesk([], true);
  assert.match(admin, /Add a seller and buyer/);
  assert.match(admin, /href="\/companies\/new"/);
  assert.doesNotMatch(member, /href="\/companies\/new"/);
  assert.match(admin, /href="\/companies\/import"/);
  assert.doesNotMatch(admin, /NaN|Infinity/);
});
test("pending breakdown excludes decisions and groups stale and blocked checks with exceptions", () => {
  const rows = initialChecks();
  rows[0].stale = true;
  rows[1].decision = "rejected";
  rows[2].report.status = "blocked";
  const html = renderDesk(rows);
  assert.match(html, /Pending review<\/dt><dd>2/);
  assert.match(html, /With exceptions <b>2/);
  assert.match(html, /Mapped <b>0/);
  for (const label of ["Outdated", "Rejected", "Blocked"])
    assert.ok(html.includes(label));
  for (const check of rows)
    assert.ok(html.includes('href="/checks/' + check.id + '"'));
});
test("summary includes all loaded checks while the ledger shows seven recent reports", () => {
  const rows = Array.from({ length: 9 }, (_, index) => ({
    ...initialChecks()[0],
    id: String(index),
  }));
  const html = renderDesk(rows);
  assert.match(html, /Mapped <b>9/);
  assert.match(html, /href="\/checks\/6"/);
  assert.doesNotMatch(html, /href="\/checks\/7"/);
});

test("recent filters count only the rows on screen and keep private notes out of the desk", () => {
  const rows = initialChecks();
  rows[0].note = "Private decision notes";
  const html = renderDesk(rows);
  assert.match(html, /Filter displayed checks/);
  assert.match(html, /3 of 3/);
  assert.doesNotMatch(html, /Private decision notes/);
});
