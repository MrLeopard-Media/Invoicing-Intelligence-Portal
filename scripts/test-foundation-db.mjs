import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const db = new PGlite();
let passed = 0;
const check = (label, fn) => async () => {
  await fn();
  passed++;
  console.log(`PASS: ${label}`);
};
async function reject(sql, params, code) {
  await assert.rejects(db.query(sql, params), (error) => error.code === code);
}
async function asUser(id, role = "authenticated") {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  await db.exec(`set role ${role}`);
}
try {
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to authenticated,anon,service_role;grant execute on function auth.uid() to authenticated,anon,service_role;`);
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/202612120001_foundation.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/202612150001_portal.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  console.log("PASS: both migrations applied");
  passed++;
  const admin = randomUUID(),
    user = randomUUID(),
    other = randomUUID(),
    outsider = randomUUID();
  for (const [id, email] of [
    [admin, "admin@example.com"],
    [user, "user@example.com"],
    [other, "other@example.com"],
    [outsider, "outside@example.com"],
  ])
    await db.query("insert into auth.users values($1,$2,now())", [id, email]);
  await asUser(admin, "service_role");
  const workspace = (
    await db.query(
      "select public.portal_bootstrap_admin($1,'Test workspace') id",
      [admin],
    )
  ).rows[0].id;
  await asUser(admin);
  const ctx = (await db.query("select public.portal_context() data")).rows[0]
    .data;
  const adminMember = ctx.member.id;
  const profile = {
    legal_name: "Example Ltd",
    registration_number: "REG 1",
    registration_jurisdiction: "CY",
    registered_address: "1 Test Lane",
    registered_activities: "Software services",
    website_url: "https://example.com",
    shop_url: "",
    contact_email: "office@example.com",
  };
  const c = (
    await db.query("select public.portal_save_company($1::jsonb) id", [
      JSON.stringify(profile),
    ])
  ).rows[0].id;
  await check(
    "company creation writes revision and audit atomically",
    async () => {
      assert.equal(
        (await db.query("select public.portal_company($1) data", [c])).rows[0]
          .data.versions.length,
        1,
      );
      assert.equal(
        (
          await db.query(
            "select count(*)::int n from app.audit_events where action='company.created'",
          )
        ).rows[0].n,
        1,
      );
    },
  )();
  await check("normalized registration duplicates are rejected", () =>
    reject(
      "select public.portal_save_company($1::jsonb)",
      [JSON.stringify({ ...profile, registration_number: "reg1" })],
      "23505",
    ),
  )();
  await check("direct writes bypassing revision/audit are denied", () =>
    reject(
      "update app.companies set legal_name='Bypass' where id=$1",
      [c],
      "42501",
    ),
  )();
  await check("stale company edits are rejected", () =>
    reject(
      "select public.portal_save_company($1::jsonb,$2,99)",
      [JSON.stringify(profile), c],
      "40001",
    ),
  )();
  await check("HTTPS validation is enforced in SQL", () =>
    reject(
      "select public.portal_save_company($1::jsonb)",
      [JSON.stringify({ ...profile, website_url: "javascript:alert(1)" })],
      "22023",
    ),
  )();
  await db.query(
    "select public.portal_create_invitation('user@example.com','user')",
  );
  await asUser(user);
  const userCtx = (await db.query("select public.portal_context() data"))
    .rows[0].data;
  const member = userCtx.member.id;
  await check("verified invited user claims standard membership", async () =>
    assert.equal(userCtx.member.role, "user"),
  )();
  await check("unassigned standard user sees no company data", async () => {
    assert.equal(
      (await db.query("select public.portal_list_companies() data")).rows[0]
        .data.total,
      0,
    );
    assert.equal(
      (await db.query("select * from app.companies")).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select public.portal_company($1) data", [c])).rows[0]
        .data,
      null,
    );
  })();
  await check("standard user cannot create a company", () =>
    reject(
      "select public.portal_save_company($1::jsonb)",
      [JSON.stringify(profile)],
      "42501",
    ),
  )();
  await check("standard user cannot access admin data", () =>
    reject("select public.portal_admin_data()", [], "42501"),
  )();
  await check("ordinary user cannot bootstrap another workspace", () =>
    reject(
      "select public.portal_bootstrap_admin($1,'Unwanted')",
      [user],
      "42501",
    ),
  )();
  await asUser(admin);
  await db.query(
    "select public.portal_update_member($1,'user',true,$2::uuid[],1)",
    [member, [c]],
  );
  await asUser(user);
  await check("assignment grants only the authorized company", async () => {
    assert.equal(
      (await db.query("select public.portal_list_companies() data")).rows[0]
        .data.total,
      1,
    );
    assert.equal(
      (await db.query("select * from app.companies")).rows.length,
      1,
    );
  })();
  await check(
    "standard users cannot import or list registration keys",
    async () => {
      await reject("select public.portal_registration_keys()", [], "42501");
      await reject(
        "select public.portal_import($1,$2)",
        [randomUUID(), JSON.stringify([profile])],
        "42501",
      );
    },
  )();
  await asUser(admin);
  const batch = randomUUID(),
    second = {
      ...profile,
      legal_name: "Buyer Ltd",
      registration_number: "ABC 2",
    };
  const doImport = (rows) =>
    db.query("select public.portal_import($1,$2) n", [
      batch,
      JSON.stringify(rows),
    ]);
  await check("batch import is atomic and idempotent", async () => {
    await assert.rejects(
      doImport([second, profile]),
      (e) => e.code === "23505",
    );
    assert.equal((await doImport([second])).rows[0].n, 1);
    assert.equal((await doImport([second])).rows[0].n, 1);
    await assert.rejects(doImport([profile]), (e) => e.code === "40001");
  })();
  const directory = async () =>
    (await db.query("select public.portal_directory() data")).rows[0].data;
  const buyer = (await directory()).find((e) => e.name === "Buyer Ltd").id;
  const mapping = {
    seller: c,
    buyer,
    title: "Support",
    category: "Software",
    sales: "Monthly support",
    expenses: "Support expense",
    rationale: "Buyer operates a platform",
    evidence: "Internal contract",
    state: "active",
    locked: true,
  };
  const save = async (value) =>
    (
      await db.query("select public.portal_save_service($1) id", [
        JSON.stringify(value),
      ])
    ).rows[0].id;
  const service = await save(mapping);
  const lookup = async (id, buy = false) =>
    (await db.query("select public.portal_services($1,$2) data", [id, buy]))
      .rows[0].data;
  await check(
    "both directions resolve the same mapping and locked versions cannot be edited",
    async () => {
      assert.equal((await lookup(buyer, true))[0].id, service);
      assert.deepEqual(await lookup(buyer), []);
      await assert.rejects(
        save({ ...mapping, id: service, version: 1, title: "Change" }),
        (e) => e.code === "22023",
      );
      await save({
        ...mapping,
        id: service,
        version: 1,
        locked: false,
        title: "Ignored",
      });
      assert.equal((await lookup(c))[0].title, mapping.title);
    },
  )();
  await asUser(user);
  await check(
    "scoped lookup hides private buyer details, expense wording and evidence",
    async () => {
      const entry = (await directory()).find((e) => e.id === buyer);
      assert.deepEqual(Object.keys(entry).sort(), [
        "assigned",
        "country",
        "id",
        "name",
      ]);
      assert.equal(entry.assigned, false);
      assert.equal((await lookup(c))[0].evidence, undefined);
      assert.equal((await lookup(c))[0].expenses, undefined);
      await assert.rejects(lookup(buyer, true), (e) => e.code === "42501");
      await assert.rejects(save(mapping), (e) => e.code === "42501");
      await reject("select * from app.services", [], "42501");
    },
  )();
  const request = randomUUID(),
    line = { id: service, version: 2, amount: 1001 };
  const input = {
    seller: c,
    buyer,
    currency: "EUR",
    total: 1001,
    lines: [line],
  };
  const submit = async (i, key = randomUUID()) =>
    (
      await db.query("select public.portal_submit_check($1,$2) id", [
        key,
        JSON.stringify(i),
      ])
    ).rows[0].id;
  const report = async (id) =>
    (await db.query("select public.portal_checks($1) data", [id])).rows[0]
      .data[0];
  await check("standard users cannot import or inspect billing history", () =>
    reject("select public.portal_history()", [], "42501"),
  )();
  const checkId = await submit(input, request);
  await check(
    "checks freeze matched descriptions and prevent duplicate submissions or tampered amounts",
    async () => {
      assert.equal(await submit(input, request), checkId);
      assert.equal(
        (await report(checkId)).report.lines[0].description,
        mapping.sales,
      );
      await assert.rejects(
        submit({ ...input, total: 899 }),
        (e) => e.code === "22023",
      );
      await assert.rejects(
        submit({ ...input, total: 2002, lines: [line, line] }),
        (e) => e.code === "22023",
      );
      await assert.rejects(
        submit({ ...input, seller: buyer, buyer: c }),
        (e) => e.code === "42501",
      );
      await assert.rejects(
        submit({ ...input, buyer: c }),
        (e) => e.code === "22023",
      );
      await reject(
        "select public.portal_review($1,'reviewed','Not allowed')",
        [checkId],
        "42501",
      );
    },
  )();
  await asUser(admin);
  await check("admin review is final for a snapshot", async () => {
    await db.query(
      "select public.portal_review($1,'reviewed','Supporting records checked')",
      [checkId],
    );
    await reject(
      "select public.portal_review($1,'rejected','Second decision')",
      [checkId],
      "40001",
    );
  })();
  const historical = {
    reference: "ISS-1",
    date: new Date().toISOString().slice(0, 10),
    seller_country: "CY",
    seller_registration: "abc2",
    buyer_country: "CY",
    buyer_registration: "reg1",
    amount: 22040,
    currency: "EUR",
    category: "Software",
  };
  const history = async (rows) =>
    (
      await db.query("select public.portal_history($1) data", [
        JSON.stringify(rows),
      ])
    ).rows[0].data;
  await check(
    "an issued invoice is imported once and conflicting references roll back",
    async () => {
      assert.equal((await history([historical])).added, 1);
      assert.equal((await history([historical])).added, 0);
      await assert.rejects(
        history([
          { ...historical, reference: "ISS-2" },
          { ...historical, amount: 100 },
        ]),
        (e) => e.code === "23505",
      );
      assert.equal((await history([])).count, 1);
    },
  )();
  await check(
    "reverse billing flags a fresh check without rewriting an older decision",
    async () => {
      assert.equal((await report(checkId)).report.status, "mapped");
      assert.equal((await report(checkId)).stale, true);
      const next = await report(await submit(input));
      assert.equal(next.report.status, "exceptions");
      assert.match(next.report.flags.join(" "), /Reverse billing/);
      await reject(
        "select public.portal_review($1,'reviewed','Should fail')",
        [next.id],
        "22023",
      );
    },
  )();
  await check(
    "a two-edge historical path flags a proposed three-company cycle",
    async () => {
      await db.query("select public.portal_save_company($1)", [
        JSON.stringify({
          ...profile,
          legal_name: "Third Ltd",
          registration_number: "THIRD",
        }),
      ]);
      await history([
        {
          ...historical,
          reference: "B-C",
          category: "Support",
          buyer_registration: "THIRD",
        },
        {
          ...historical,
          reference: "C-A",
          category: "Support",
          seller_registration: "THIRD",
        },
      ]);
      const support = await save({
        ...mapping,
        category: "Support",
        title: "Field support",
      });
      const result = await report(
        await submit({
          ...input,
          lines: [{ ...line, id: support, version: 1 }],
        }),
      );
      assert.match(result.report.flags.join(" "), /3-company billing cycle/);
    },
  )();
  const pending = await submit(input);
  await save({
    ...mapping,
    id: service,
    version: 2,
    state: "blocked",
    locked: false,
  });
  await check("stale and blocked checks cannot be cleared", async () => {
    assert.equal((await report(pending)).stale, true);
    await reject(
      "select public.portal_review($1,'reviewed','Should fail')",
      [pending],
      "22023",
    );
    const denied = await submit({ ...input, lines: [{ ...line, version: 3 }] });
    assert.equal((await report(denied)).report.status, "blocked");
    await reject(
      "select public.portal_review($1,'reviewed','Should fail')",
      [denied],
      "22023",
    );
    await db.query(
      "select public.portal_review($1,'rejected','Blocked by reviewer')",
      [denied],
    );
  })();
  await asUser(admin);
  await db.query("select public.portal_archive_company($1,1,true)", [c]);
  await asUser(user);
  await check("archival revokes access to previous checks", async () =>
    assert.equal(await report(checkId), undefined),
  )();
  await check("archived company disappears for a standard user", async () =>
    assert.equal(
      (await db.query("select public.portal_company($1) data", [c])).rows[0]
        .data,
      null,
    ),
  )();
  await asUser(admin);
  await db.query("select public.portal_archive_company($1,2,false)", [c]);
  await check("archive and restore preserve version history", async () =>
    assert.equal(
      (await db.query("select public.portal_company($1) data", [c])).rows[0]
        .data.versions.length,
      3,
    ),
  )();
  await db.query(
    "select public.portal_update_member($1,'user',false,$2::uuid[],2)",
    [member, [c]],
  );
  await asUser(user);
  await check(
    "disabled membership loses API and direct RLS access immediately",
    async () => {
      await reject("select public.portal_list_companies()", [], "42501");
      assert.equal(
        (await db.query("select * from app.companies")).rows.length,
        0,
      );
      assert.equal(
        (await db.query("select public.portal_context() data")).rows[0].data,
        null,
      );
    },
  )();
  await asUser(admin);
  await check("last active administrator cannot be disabled", () =>
    reject(
      "select public.portal_update_member($1,'user',false,'{}',1)",
      [adminMember],
      "22023",
    ),
  )();
  await db.exec("reset role");
  const w2 = randomUUID(),
    m2 = randomUUID(),
    c2 = randomUUID();
  await db.query("insert into app.workspaces(id,name) values($1,'Other')", [
    w2,
  ]);
  await db.query(
    "insert into app.memberships(id,workspace_id,user_id,email,role) values($1,$2,$3,'outside@example.com','admin')",
    [m2, w2, outsider],
  );
  await db.query(
    "insert into app.companies(id,workspace_id,legal_name,registration_number,registration_jurisdiction,profile,created_by) values($1,$2,'Other','REG 2','CY','{}',$3)",
    [c2, w2, m2],
  );
  await asUser(admin);
  await check(
    "another workspace is inaccessible even to administrators",
    async () => {
      assert.equal(
        (await db.query("select public.portal_company($1) data", [c2])).rows[0]
          .data,
        null,
      );
      await reject(
        "select public.portal_update_member($1,'user',true,$2::uuid[],3)",
        [member, [c2]],
        "22023",
      );
    },
  )();
  await asUser(outsider);
  await check("checks and directory stay within the workspace", async () => {
    assert.equal(await report(checkId), undefined);
    assert.equal((await directory()).length, 1);
    await assert.rejects(save(mapping), (e) => e.code === "22023");
  })();
  await asUser(other);
  await check("uninvited authenticated user gets no workspace", async () =>
    assert.equal(
      (await db.query("select public.portal_context() data")).rows[0].data,
      null,
    ),
  )();
  await asUser("", "anon");
  await check("anonymous users cannot execute application commands", () =>
    reject("select public.portal_context()", [], "42501"),
  )();
  console.log(
    `Completed ${passed} foundation database checks. Hosted Supabase Auth and email remain separate integration checks.`,
  );
} finally {
  await db.close();
}
