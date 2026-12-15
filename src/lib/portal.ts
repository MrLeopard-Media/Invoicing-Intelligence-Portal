import { z } from "zod";
export type Entity = {
  id: string;
  name: string;
  country: string;
  assigned: boolean;
};
const description = z
  .string()
  .trim()
  .min(1)
  .max(1600)
  .refine((s) => s.split(/\n\s*\n/).length <= 2, "Use at most two paragraphs.");
export const serviceInput = z
  .object({
    id: z.uuid().optional(),
    version: z.number().int().positive().optional(),
    seller: z.uuid(),
    buyer: z.uuid(),
    title: z.string().trim().min(1).max(120),
    category: z.string().trim().min(1).max(120),
    sales: description,
    expenses: description,
    evidence: z.string().trim().min(1).max(1600),
    rationale: z.string().trim().min(1).max(1600),
    state: z.enum(["active", "blocked", "retired"]),
    locked: z.boolean(),
  })
  .refine((x) => x.seller !== x.buyer, "Choose two different companies.");
export type Service = Omit<z.infer<typeof serviceInput>, "id" | "version"> & {
  id: string;
  version: number;
  stale: boolean;
};
export const currencies = [
  "EUR",
  "USD",
  "GBP",
  "BDT",
  "AED",
  "CHF",
  "CAD",
  "AUD",
] as const;
export function cents(value: string) {
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(value)) return 0;
  const [whole, part = ""] = value.split(".");
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
}
export const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(amount / 100);
export function splitAmount(total: number, count: number) {
  if (
    !Number.isSafeInteger(total) ||
    total < 0 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 10
  )
    throw new Error("Invalid allocation");
  return Array.from(
    { length: count },
    (_, i) => Math.floor(total / count) + (i < total % count ? 1 : 0),
  );
}
export function percentages(amounts: number[]) {
  const total = amounts.reduce((s, a) => s + BigInt(a), 0n);
  if (total <= 0n) throw new Error("Missing amount");
  const parts = amounts.map((a, i) => ({
    i,
    bp: Number((BigInt(a) * 10000n) / total),
    rem: (BigInt(a) * 10000n) % total,
  }));
  const leftover = 10000 - parts.reduce((s, p) => s + p.bp, 0);
  [...parts]
    .sort((a, b) => Number(b.rem - a.rem))
    .slice(0, leftover)
    .forEach((p) => p.bp++);
  return parts.map((p) => (p.bp / 100).toFixed(2));
}
const unit = z.number().int().positive().max(99999999999999);
export const checkInput = z
  .object({
    seller: z.uuid(),
    buyer: z.uuid(),
    currency: z.enum(currencies),
    total: unit,
    lines: z
      .array(
        z.object({
          id: z.uuid(),
          version: z.number().int().positive(),
          amount: unit,
        }),
      )
      .min(1)
      .max(10),
  })
  .refine(
    (x) =>
      x.seller !== x.buyer &&
      new Set(x.lines.map((l) => l.id)).size === x.lines.length &&
      x.lines.reduce((s, l) => s + l.amount, 0) === x.total,
  );
export type Check = {
  id: string;
  created_at: string;
  stale: boolean;
  seller: string;
  buyer: string;
  decision: "reviewed" | "rejected" | "needs_info" | null;
  note: string | null;
  reviewed_at: string | null;
  report: {
    status: "mapped" | "exceptions" | "blocked";
    seller: string;
    buyer: string;
    seller_country: string;
    buyer_country: string;
    seller_version: number;
    buyer_version: number;
    total: number;
    currency: string;
    flags: string[];
    history_count: number;
    lines: {
      id: string;
      version: number;
      amount: number;
      title: string;
      category: string;
      description: string;
      finding: string;
      rationale: string | null;
    }[];
  };
};
export const decisions = {
  reviewed: "Reviewed",
  rejected: "Rejected",
  needs_info: "More information needed",
};
export const findings = {
  mapped: "Mapped",
  exceptions: "Exceptions",
  blocked: "Blocked",
};
export function csvCell(value: string) {
  const safe = /^[\s\uFEFF]*[+=@-]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
