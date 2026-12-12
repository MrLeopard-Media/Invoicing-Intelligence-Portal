/** Portable PostgreSQL smoke check; NOT a hosted Supabase/RLS integration test.
 * npm install --prefix .local/schema-check --no-audit --no-fund --save-exact @electric-sql/pglite@0.6.3
 * node scripts/check-schema.mjs
 */
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PGlite } from '../.local/schema-check/node_modules/@electric-sql/pglite/dist/index.js';

const db = new PGlite();
let checks = 0;
async function rejects(sql, params, code, label) {
  try {
    await db.query(sql, params);
    assert.fail(`${label}: unexpectedly accepted`);
  } catch (error) {
    assert.equal(error.code, code, `${label}: wrong error (${error.message})`);
    checks++;
    console.log(`PASS: ${label}`);
  }
}
try {
  await db.exec(await readFile(new URL('../db/design/schema.sql', import.meta.url), 'utf8'));
  const tables = await db.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='app'");
  assert.equal(tables.rows[0].n, 28);
  checks++;
  console.log('PASS: complete schema executes with 28 tables');
  const w1=randomUUID(), w2=randomUUID(), member=randomUUID();
  const seller=randomUUID(), buyer=randomUUID(), outsider=randomUUID();
  await db.query('INSERT INTO app.workspaces(id,name) VALUES ($1,$2),($3,$4)',[w1,'Demo',w2,'Other']);
  await db.query('INSERT INTO app.memberships(id,workspace_id,user_id,role) VALUES ($1,$2,$3,$4)',[member,w1,randomUUID(),'admin']);
  const companySQL='INSERT INTO app.companies(id,workspace_id,legal_name,registration_number,registration_jurisdiction) VALUES ($1,$2,$3,$4,$5)';
  await db.query(companySQL,[seller,w1,'Seller','S-001','EX']);
  await db.query(companySQL,[buyer,w1,'Buyer','B-001','EX']);
  await db.query(companySQL,[outsider,w2,'Other','O-001','EX']);
  await rejects(companySQL,[randomUUID(),w1,'Duplicate',' s-001 ','ex'],'23505','normalized registration uniqueness');
  const edge=randomUUID();
  const edgeSQL='INSERT INTO app.relationships(id,workspace_id,seller_id,buyer_id) VALUES ($1,$2,$3,$4)';
  await db.query(edgeSQL,[edge,w1,seller,buyer]);
  await db.query(edgeSQL,[randomUUID(),w1,buyer,seller]);
  checks++;
  console.log('PASS: opposite directional relationships coexist');
  await rejects(edgeSQL,[randomUUID(),w1,seller,buyer],'23505','duplicate directional edge rejected');
  await rejects(edgeSQL,[randomUUID(),w1,seller,seller],'23514','self relationship rejected');
  await rejects(edgeSQL,[randomUUID(),w1,seller,outsider],'23503','cross-workspace relationship rejected');
  await rejects('UPDATE app.relationships SET locked=true WHERE id=$1',[edge],'23514','lock requires nonempty reason');
  await rejects('UPDATE app.relationships SET current_version=99 WHERE id=$1',[edge],'23503','current pointer requires an existing own revision');
  const a=randomUUID();
  const assessmentSQL=`INSERT INTO app.assessments(id,workspace_id,seller_id,buyer_id,created_by,amount_minor,currency,currency_exponent,status,input_snapshot,input_hash,idempotency_key)
    VALUES ($1,$2,$3,$4,$5,$6,'EUR',2,'queued','{}','demo-hash',$7)`;
  await db.query(assessmentSQL,[a,w1,seller,buyer,member,125000,'demo-1']);
  await rejects(assessmentSQL,[randomUUID(),w1,seller,buyer,member,0,'zero'],'23514','zero invoice amount rejected');
  await rejects(assessmentSQL,[randomUUID(),w1,seller,buyer,member,10,'demo-1'],'23505','duplicate assessment request rejected');
  const category=randomUUID(), description=randomUUID(), revision=randomUUID();
  await db.query('INSERT INTO app.service_categories(id,workspace_id,code,name) VALUES ($1,$2,$3,$4)',[category,w1,'software','Software']);
  await db.query("INSERT INTO app.descriptions(id,workspace_id,company_id,direction) VALUES ($1,$2,$3,'sales')",[description,w1,seller]);
  const revisionSQL=`INSERT INTO app.description_versions(id,workspace_id,description_id,version,category_id,title,paragraphs,status,input_hash)
    VALUES ($1,$2,$3,$4,$5,'Delivery',$6,'published','demo')`;
  await db.query(revisionSQL,[revision,w1,description,1,category,['One paragraph.']]);
  await rejects(revisionSQL,[randomUUID(),w1,description,2,category,['A','B','C']],'23514','description paragraph limit enforced');
  await db.query("INSERT INTO app.assessment_items(workspace_id,assessment_id,position,description_version_id,wording_snapshot) VALUES ($1,$2,1,$3,'{}')",[w1,a,revision]);
  await rejects("INSERT INTO app.assessment_items(workspace_id,assessment_id,position,description_version_id,wording_snapshot) VALUES ($1,$2,11,$3,'{}')",[w1,a,revision],'23514','eleventh item position rejected');
  const rls = await db.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='app' AND c.relkind='r' AND NOT c.relrowsecurity");
  assert.equal(rls.rows[0].n,0);
  checks++;
  console.log('PASS: RLS enabled on every domain table');
  await db.exec('CREATE ROLE portal_smoke_reader; GRANT USAGE ON SCHEMA app TO portal_smoke_reader; GRANT SELECT ON ALL TABLES IN SCHEMA app TO portal_smoke_reader; SET ROLE portal_smoke_reader;');
  const hidden=await db.query('SELECT * FROM app.companies');
  assert.equal(hidden.rows.length,0);
  checks++;
  console.log('PASS: unprivileged reader sees no rows without policies');
  await db.exec('RESET ROLE;');
  console.log(`Completed ${checks} schema smoke checks. Production security and service invariants remain unimplemented.`);
} finally {
  await db.close();
}
