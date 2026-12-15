import assert from "node:assert/strict";
import test from "node:test";
import {
  companies,
  mappings,
  initialChecks,
  sampleCheck,
} from "../src/lib/sample";
import { splitAmount } from "../src/lib/portal";

test("each sample visit has independent companies and fresh check history", () => {
  const a = initialChecks(),
    b = initialChecks();
  a[0].decision = "reviewed";
  a[0].report.lines[0].amount = 0;
  assert.equal(b.length, 3);
  assert.equal(b[0].decision, null);
  assert.equal(b[0].report.lines[0].amount, 285000);
  assert.equal(b.filter((c) => c.report.status === "exceptions").length, 1);
  for (const company of companies) {
    assert.ok(mappings.some((m) => m.seller === company.id));
    assert.ok(mappings.some((m) => m.buyer === company.id));
  }
});
test("sample checks preserve cents and flag services missing a buyer mapping", () => {
  const total = 123457;
  const split = splitAmount(total, 2);
  const input = {
    seller: companies[0].id,
    buyer: companies[1].id,
    total,
    currency: "EUR",
    lines: mappings
      .slice(0, 2)
      .map((m, i) => ({ id: m.id, version: 1, amount: split[i] })),
  };
  const run = (value: unknown) =>
    sampleCheck(value, "sample-4", "2026-12-15T12:00:00Z").report;
  const report = run(input);
  assert.equal(report.status, "mapped");
  assert.deepEqual(
    report.lines.map((l) => l.amount),
    [61729, 61728],
  );
  assert.equal(run({ ...input, buyer: companies[4].id }).status, "exceptions");
  assert.throws(() => run({ ...input, seller: companies[2].id }));
  assert.throws(() =>
    run({ ...input, buyer: "12345678-1234-4678-9234-123456789012" }),
  );
  assert.throws(() => run({ ...input, total: 50 }));
});
