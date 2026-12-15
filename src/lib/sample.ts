import { checkInput, type Check, type Entity } from "./portal";

// All identifiers belong to the fictional directory. These values never describe
// a Supabase user, membership or session.
export const sampleAccount = "demo@example.test";
export const companies = [
  ["Aster Digital Services", "CY", "Software implementation and support"],
  ["Northline Commerce", "GB", "Wholesale retail and online distribution"],
  ["Meridian Advisory", "CY", "Business consulting and process analysis"],
  ["Forma Creative Studio", "DE", "Graphic design and production"],
  ["Atlas Operations", "CY", "Administrative and operational support"],
].map(
  ([name, country, activity], i) =>
    ({
      id: `10000000-1000-4000-8000-00000000000${i}`,
      name,
      country,
      activity,
      assigned: true,
      registration: "EX-100" + i,
    }) satisfies Entity & { activity: string; registration: string },
);

export const mappings = (
  [
    [
      0,
      1,
      "Storefront maintenance",
      "Engineering",
      "Monthly support for the online storefront, including checkout fixes and release testing.",
      "Online store maintenance and testing.",
      "Northline operates the store supported by Aster.",
    ],
    [
      0,
      1,
      "Analytics integration",
      "Engineering",
      "Configuration and validation of storefront reporting events.",
      "Reporting system integration.",
      "Northline uses the event reports to manage its catalog.",
    ],
    [
      0,
      2,
      "Reporting automation",
      "Engineering",
      "Implementation of scheduled management reports.",
      "Automated reporting services.",
      "Meridian uses reports during advisory engagements.",
    ],
    [
      3,
      1,
      "Product illustration",
      "Creative",
      "Original product illustrations for the seasonal catalog.",
      "Artwork for catalog production.",
      "Northline publishes a seasonal product catalog.",
    ],
    [
      2,
      0,
      "Workflow review",
      "Advisory",
      "Review of service ticket escalation procedures.",
      "Operational process review.",
      "Aster operates a technical support desk.",
    ],
    [
      4,
      2,
      "Document indexing",
      "Operations",
      "Indexing of client records by engagement.",
      "Records administration.",
      "Meridian needs a structured document index.",
    ],
    [
      1,
      4,
      "Office supplies",
      "Procurement",
      "Delivery of office consumables for the support team.",
      "Office supplies for staff.",
      "Atlas coordinates office operations.",
    ],
    [
      2,
      3,
      "Production planning",
      "Advisory",
      "Review of production timelines and staffing for the studio.",
      "Production planning review.",
      "Forma coordinates designers across several deadlines.",
    ],
  ] as const
).map(([seller, buyer, title, category, sales, expenses, rationale], i) => ({
  id: `20000000-2000-4000-8000-00000000000${i}`,
  seller: companies[seller].id,
  buyer: companies[buyer].id,
  title,
  category,
  sales,
  expenses,
  rationale,
  state: "active" as const,
  stale: false,
  version: 1,
}));

export function sampleCheck(
  raw: unknown,
  id: string,
  created_at: string,
): Check {
  const input = checkInput.parse(raw);
  const seller = companies.find((c) => c.id === input.seller),
    buyer = companies.find((c) => c.id === input.buyer);
  if (!seller || !buyer) throw Error("Select two sample companies.");
  const lines = input.lines.map((line) => {
    const item = mappings.find(
      (m) =>
        m.id === line.id &&
        m.seller === seller.id &&
        m.version === line.version,
    );
    if (!item) throw Error("Choose a service for this seller.");
    const matched = item.buyer === buyer.id;
    return {
      ...line,
      title: item.title,
      category: item.category,
      description: item.sales,
      finding: matched ? "Mapped" : "Unmapped",
      rationale: matched ? item.rationale : null,
    };
  });
  const flags = lines
    .filter((l) => !l.rationale)
    .map((l) => l.title + " has no mapping for this buyer.");
  return {
    id,
    created_at,
    seller: seller.id,
    buyer: buyer.id,
    stale: false,
    decision: null,
    note: null,
    reviewed_at: null,
    report: {
      seller: seller.name,
      buyer: buyer.name,
      seller_country: seller.country,
      buyer_country: buyer.country,
      seller_version: 1,
      buyer_version: 1,
      currency: input.currency,
      total: input.total,
      flags,
      lines,
      history_count: 0,
      status: flags.length ? "exceptions" : "mapped",
    },
  };
}
export function initialChecks(): Check[] {
  return [
    [0, 1, 285000],
    [2, 4, 94000],
    [3, 1, 86000],
  ].map(([s, b, total], i) => {
    const m = mappings[s];
    return sampleCheck(
      {
        seller: m.seller,
        buyer: companies[b].id,
        total,
        currency: "EUR",
        lines: [{ id: m.id, version: 1, amount: total }],
      },
      "sample-" + (3 - i),
      `2026-12-${15 - i}T08:00:00Z`,
    );
  });
}
