import test from "node:test";
import assert from "node:assert/strict";
import {
  companySchema,
  safeNext,
  databaseMessage,
} from "../src/lib/validation";
const base = {
  legal_name: " Acme Ltd ",
  registration_number: " EX 1 ",
  registration_jurisdiction: "cy",
  registered_address: "1 Main Street",
  registered_activities: "Software development",
  website_url: "https://example.com",
  shop_url: "",
  contact_email: "office@example.com",
};
test("normalizes company identity and preserves registered details", () => {
  const c = companySchema.parse(base);
  assert.equal(c.legal_name, "Acme Ltd");
  assert.equal(c.registration_jurisdiction, "CY");
});
test("rejects missing registered evidence and oversized inputs", () => {
  for (const key of [
    "legal_name",
    "registered_address",
    "registered_activities",
  ])
    assert.equal(
      companySchema.safeParse({ ...base, [key]: "" }).success,
      false,
    );
  assert.equal(
    companySchema.safeParse({
      ...base,
      registered_activities: "x".repeat(10001),
    }).success,
    false,
  );
});
test("rejects unsafe or credential-bearing website URLs", () => {
  for (const url of [
    "javascript:alert(1)",
    "file:///etc/passwd",
    "http://example.com",
    "https://user:secret@example.com",
  ])
    assert.equal(
      companySchema.safeParse({ ...base, website_url: url }).success,
      false,
    );
});
test("keeps auth redirects local", () => {
  for (const value of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
  ])
    assert.equal(safeNext(value), "/dashboard");
  assert.equal(safeNext("/account/password"), "/account/password");
});
test("database errors do not disclose internals", () => {
  assert.equal(
    databaseMessage({ message: "secret SQL connection info" }),
    "We could not save the change. Check the fields and try again.",
  );
  assert.match(databaseMessage({ code: "40001" }), /changed/);
});
