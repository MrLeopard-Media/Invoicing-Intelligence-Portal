// Private loopback fixture. The application still calls Supabase's normal HTTP client.
// No hosted project, credentials, mail delivery or production routes are used.
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
const db = new PGlite(),
  key = randomUUID(),
  session = randomUUID();
const user = {
  id: randomUUID(),
  email: "demo@example.test",
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: new Date().toISOString(),
};
await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$ select '${user.id}'::uuid $$;
 grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
for (const name of (await readdir("supabase/migrations"))
  .filter((n) => n.endsWith(".sql"))
  .sort())
  await db.exec(await readFile("supabase/migrations/" + name, "utf8"));
await db.query("insert into auth.users values ($1,$2,now())", [
  user.id,
  user.email,
]);
await db.query("select public.portal_bootstrap_admin($1,'Sample workspace')", [
  user.id,
]);
await db.exec("set role authenticated");
const names = (
  await db.query(
    "select proname from pg_proc where proname like 'portal_%' and pronamespace='public'::regnamespace",
  )
).rows.map((r) => r.proname);
async function rpc(name, args) {
  if (
    !names.includes(name) ||
    Object.keys(args).some((k) => !/^p_[a-z_]+$/.test(k))
  )
    throw Error("Unavailable");
  const params = Object.keys(args).map((k, i) => k + " => $" + (i + 1));
  const values = Object.entries(args).map(([k, v]) =>
    v && typeof v === "object" && k !== "p_companies" ? JSON.stringify(v) : v,
  );
  return (
    await db.query(
      "select public." + name + "(" + params.join(",") + ") value",
      values,
    )
  ).rows[0].value;
}
const ids = [];
for (const [
  i,
  [legal_name, registration_jurisdiction, registered_activities],
] of [
  ["Aster Digital Services", "CY", "Software implementation and support"],
  ["Northline Commerce", "GB", "Wholesale retail and online distribution"],
  ["Meridian Advisory", "CY", "Business consulting and process analysis"],
  ["Forma Creative Studio", "DE", "Graphic design and production"],
  ["Atlas Operations", "CY", "Administrative and operational support"],
].entries())
  ids.push(
    await rpc("portal_save_company", {
      p_profile: {
        legal_name,
        registration_jurisdiction,
        registered_activities,
        registered_address: "Sample Street " + (i + 1),
        registration_number: "EX-100" + i,
        website_url: "",
        shop_url: "",
        contact_email: "",
      },
    }),
  );
const services = [];
for (const [i, [a, b, title, category, sales, expenses, rationale]] of [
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
    "Production of original product illustrations for the seasonal catalog.",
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
].entries())
  services.push(
    await rpc("portal_save_service", {
      p_data: {
        seller: ids[a],
        buyer: ids[b],
        title,
        category,
        sales,
        expenses,
        rationale,
        evidence: "Synthetic catalog · page " + (i + 1),
        state: "active",
        locked: false,
      },
    }),
  );
for (const [a, b, i, total] of [
  [3, 1, 3, 86000],
  [0, 4, 2, 94000],
  [0, 1, 0, 285000],
])
  await rpc("portal_submit_check", {
    p_request: randomUUID(),
    p_input: {
      seller: ids[a],
      buyer: ids[b],
      currency: "EUR",
      total,
      lines: [{ id: services[i], amount: total, version: 1 }],
    },
  });
const api = createServer(async (req, res) => {
  function send(status, body) {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  }
  const path = req.url.split("?")[0];
  if (req.headers.apikey !== key)
    return send(403, { message: "Local demo only" });
  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 950000) return send(413, {});
    }
    const data = JSON.parse(raw || "{}");
    if (
      path === "/auth/v1/token" &&
      data.email === user.email &&
      data.password === key
    )
      return send(200, {
        access_token: session,
        token_type: "bearer",
        refresh_token: randomUUID(),
        expires_in: 3600,
        user,
      });
    if (req.headers.authorization !== "Bearer " + session)
      return send(401, { message: "Demo session required" });
    if (path === "/auth/v1/user" && req.method === "GET")
      return send(200, user);
    if (path === "/auth/v1/logout") return send(204, {});
    if (path.startsWith("/rest/v1/rpc/") && req.method === "POST")
      return send(200, await rpc(path.split("/").pop(), data));
    send(404, { message: "Unavailable in sample workspace" });
  } catch (e) {
    send(400, { code: e.code, message: "Demo request failed" });
  }
});
api.listen(0, "127.0.0.1", () => {
  const port = api.address().port;
  const dev = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3100",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:" + port,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
        SUPABASE_SERVICE_ROLE_KEY: "",
        APP_BASE_URL: "http://127.0.0.1:3100",
        PORTAL_DEMO: "yes",
      },
    },
  );
  dev.on("exit", () => {
    api.close();
    process.exit();
  });
  for (const signal of ["SIGTERM", "SIGINT"])
    process.once(signal, () => dev.kill(signal));
});
