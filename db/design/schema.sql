-- REVIEW DRAFT: not a production migration. See docs/architecture/DATABASE.md.
-- Portable PostgreSQL baseline. No Supabase Auth policies, grants, vector extension,
-- immutable-history triggers or command functions are implemented here.
BEGIN;
CREATE SCHEMA app;
REVOKE ALL ON SCHEMA app FROM PUBLIC;
CREATE TABLE app.workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('admin','user')),
  active boolean NOT NULL DEFAULT true,
  UNIQUE (workspace_id, user_id)
);

CREATE TABLE app.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  legal_name text NOT NULL CHECK (length(trim(legal_name)) > 0),
  registration_number text NOT NULL CHECK (length(trim(registration_number)) > 0),
  registration_jurisdiction text NOT NULL,
  current_version integer,
  row_version integer NOT NULL DEFAULT 1 CHECK (row_version > 0),
  archived_at timestamptz
);

CREATE TABLE app.company_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  membership_id uuid NOT NULL,
  company_id uuid NOT NULL,
  assigned_by uuid NOT NULL,
  UNIQUE (workspace_id, membership_id, company_id),
  FOREIGN KEY (workspace_id, membership_id) REFERENCES app.memberships(workspace_id,id),
  FOREIGN KEY (workspace_id, company_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id, assigned_by) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.company_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  company_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  legal_name text NOT NULL,
  registered_address jsonb NOT NULL DEFAULT '{}',
  tax_jurisdictions text[] NOT NULL DEFAULT '{}',
  registered_activities text NOT NULL DEFAULT '',
  website_url text,
  shop_url text,
  contact_email text,
  profile_snapshot jsonb NOT NULL,
  input_hash text NOT NULL,
  created_by uuid NOT NULL,
  UNIQUE (workspace_id, company_id, version),
  FOREIGN KEY (workspace_id, company_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id, created_by) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  company_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('upload','website','shop','registry','history')),
  source_url text,
  object_key text,
  content_hash text,
  status text NOT NULL CHECK (status IN ('pending','quarantined','processing','ready','failed','archived')),
  captured_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}',
  CHECK (source_url IS NOT NULL OR object_key IS NOT NULL),
  FOREIGN KEY (workspace_id, company_id) REFERENCES app.companies(workspace_id,id)
);

CREATE TABLE app.evidence_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  source_id uuid NOT NULL,
  locator jsonb NOT NULL,
  content text NOT NULL,
  content_hash text NOT NULL,
  FOREIGN KEY (workspace_id, source_id) REFERENCES app.sources(workspace_id,id)
);

CREATE TABLE app.service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  code text NOT NULL,
  name text NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  UNIQUE (workspace_id,code)
);

CREATE TABLE app.offerings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  company_id uuid NOT NULL,
  source_id uuid NOT NULL,
  category_id uuid NOT NULL,
  title text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}',
  FOREIGN KEY (workspace_id, company_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id, source_id) REFERENCES app.sources(workspace_id,id),
  FOREIGN KEY (workspace_id, category_id) REFERENCES app.service_categories(workspace_id,id)
);

CREATE TABLE app.rulesets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  name text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  jurisdiction text NOT NULL,
  content jsonb NOT NULL,
  source_references jsonb NOT NULL,
  reviewed_by uuid,
  valid_from date NOT NULL,
  valid_until date,
  CHECK (valid_until IS NULL OR valid_until >= valid_from),
  UNIQUE (workspace_id,name,jurisdiction,version),
  FOREIGN KEY (workspace_id, reviewed_by) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.pricing_benchmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  category_id uuid NOT NULL,
  jurisdiction text NOT NULL,
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  unit text NOT NULL,
  low_minor bigint NOT NULL CHECK (low_minor >= 0),
  high_minor bigint NOT NULL CHECK (high_minor >= low_minor),
  source_reference jsonb NOT NULL,
  valid_from date NOT NULL,
  valid_until date NOT NULL CHECK (valid_until >= valid_from),
  reviewed_by uuid NOT NULL,
  FOREIGN KEY (workspace_id, category_id) REFERENCES app.service_categories(workspace_id,id),
  FOREIGN KEY (workspace_id, reviewed_by) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  seller_id uuid NOT NULL,
  buyer_id uuid NOT NULL,
  current_version integer,
  locked boolean NOT NULL DEFAULT false,
  lock_reason text,
  row_version integer NOT NULL DEFAULT 1 CHECK (row_version > 0),
  archived_at timestamptz,
  CHECK (seller_id <> buyer_id),
  CHECK (NOT locked OR coalesce(length(trim(lock_reason)), 0) > 0),
  UNIQUE (workspace_id,seller_id,buyer_id),
  FOREIGN KEY (workspace_id,seller_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id,buyer_id) REFERENCES app.companies(workspace_id,id)
);

CREATE TABLE app.relationship_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  relationship_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  decision text NOT NULL CHECK (decision IN ('approved','rejected','needs_review')),
  confidence numeric(5,4) CHECK (confidence BETWEEN 0 AND 1),
  commercial_rationale text NOT NULL,
  legal_rationale text NOT NULL,
  accounting_rationale text NOT NULL,
  banking_rationale text NOT NULL,
  evidence_refs jsonb NOT NULL DEFAULT '[]',
  input_snapshot jsonb NOT NULL,
  input_hash text NOT NULL,
  origin text NOT NULL CHECK (origin IN ('ai','manual','assessment')),
  expires_at timestamptz,
  reviewed_by uuid,
  UNIQUE (workspace_id,relationship_id,version),
  FOREIGN KEY (workspace_id,relationship_id) REFERENCES app.relationships(workspace_id,id),
  FOREIGN KEY (workspace_id,reviewed_by) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.descriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  company_id uuid NOT NULL,
  direction text NOT NULL CHECK (direction IN ('sales','expenses')),
  current_version integer,
  locked boolean NOT NULL DEFAULT false,
  lock_reason text,
  row_version integer NOT NULL DEFAULT 1 CHECK (row_version > 0),
  archived_at timestamptz,
  CHECK (NOT locked OR coalesce(length(trim(lock_reason)), 0) > 0),
  FOREIGN KEY (workspace_id,company_id) REFERENCES app.companies(workspace_id,id)
);

CREATE TABLE app.description_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  description_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  category_id uuid NOT NULL,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  paragraphs text[] NOT NULL CHECK (cardinality(paragraphs) BETWEEN 1 AND 2),
  status text NOT NULL CHECK (status IN ('draft','published','rejected')),
  evidence_refs jsonb NOT NULL DEFAULT '[]',
  input_hash text NOT NULL,
  UNIQUE (workspace_id,description_id,version),
  FOREIGN KEY (workspace_id,description_id) REFERENCES app.descriptions(workspace_id,id),
  FOREIGN KEY (workspace_id,category_id) REFERENCES app.service_categories(workspace_id,id)
);

CREATE TABLE app.description_compatibilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  relationship_version_id uuid NOT NULL,
  description_version_id uuid NOT NULL,
  decision text NOT NULL CHECK (decision IN ('compatible','incompatible','needs_review')),
  rationale text NOT NULL,
  evidence_refs jsonb NOT NULL DEFAULT '[]',
  UNIQUE (workspace_id,relationship_version_id,description_version_id),
  FOREIGN KEY (workspace_id,relationship_version_id) REFERENCES app.relationship_versions(workspace_id,id),
  FOREIGN KEY (workspace_id,description_version_id) REFERENCES app.description_versions(workspace_id,id)
);

CREATE TABLE app.assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  seller_id uuid NOT NULL,
  buyer_id uuid NOT NULL,
  created_by uuid NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  currency_exponent integer NOT NULL CHECK (currency_exponent BETWEEN 0 AND 4),
  amount_basis text NOT NULL DEFAULT 'gross' CHECK (amount_basis = 'gross'),
  status text NOT NULL CHECK (status IN ('queued','running','completed','failed','cancelled')),
  input_snapshot jsonb NOT NULL,
  input_hash text NOT NULL,
  idempotency_key text NOT NULL,
  CHECK (seller_id <> buyer_id),
  UNIQUE (workspace_id,created_by,idempotency_key),
  FOREIGN KEY (workspace_id,seller_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id,buyer_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id,created_by) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.assessment_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  assessment_id uuid NOT NULL,
  position integer NOT NULL CHECK (position BETWEEN 1 AND 10),
  description_version_id uuid NOT NULL,
  wording_snapshot jsonb NOT NULL,
  quantity numeric(20,6) CHECK (quantity > 0),
  unit text,
  UNIQUE (workspace_id,assessment_id,position),
  UNIQUE (workspace_id,assessment_id,description_version_id),
  FOREIGN KEY (workspace_id,assessment_id) REFERENCES app.assessments(workspace_id,id),
  FOREIGN KEY (workspace_id,description_version_id) REFERENCES app.description_versions(workspace_id,id)
);

CREATE TABLE app.assessment_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  assessment_id uuid NOT NULL,
  recommendation text NOT NULL CHECK (recommendation IN ('pass_candidate','rejected','needs_review')),
  checks jsonb NOT NULL,
  allocations jsonb NOT NULL DEFAULT '[]',
  description_advice jsonb NOT NULL DEFAULT '[]',
  alternatives jsonb NOT NULL DEFAULT '[]',
  limitations jsonb NOT NULL DEFAULT '[]',
  version_metadata jsonb NOT NULL,
  input_hash text NOT NULL,
  UNIQUE (workspace_id,assessment_id,id),
  FOREIGN KEY (workspace_id,assessment_id) REFERENCES app.assessments(workspace_id,id)
);

CREATE TABLE app.review_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  assessment_id uuid NOT NULL,
  result_id uuid NOT NULL,
  reviewer_id uuid NOT NULL,
  decision text NOT NULL CHECK (decision IN ('approve','reject','request_info')),
  reason text NOT NULL CHECK (length(trim(reason)) > 0),
  FOREIGN KEY (workspace_id,assessment_id,result_id) REFERENCES app.assessment_results(workspace_id,assessment_id,id),
  FOREIGN KEY (workspace_id,reviewer_id) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.history_coverage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  company_id uuid NOT NULL,
  source_system text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  completeness text NOT NULL CHECK (completeness IN ('complete','partial','unknown')),
  notes text NOT NULL DEFAULT '',
  FOREIGN KEY (workspace_id,company_id) REFERENCES app.companies(workspace_id,id)
);

CREATE TABLE app.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  seller_id uuid NOT NULL,
  buyer_id uuid NOT NULL,
  category_id uuid NOT NULL,
  source_id uuid NOT NULL,
  source_system text NOT NULL,
  external_reference text NOT NULL,
  line_reference text NOT NULL,
  issued_on date NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL CHECK (status IN ('issued','paid','void','credited')),
  CHECK (seller_id <> buyer_id),
  UNIQUE (workspace_id,source_system,external_reference,line_reference),
  FOREIGN KEY (workspace_id,seller_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id,buyer_id) REFERENCES app.companies(workspace_id,id),
  FOREIGN KEY (workspace_id,category_id) REFERENCES app.service_categories(workspace_id,id),
  FOREIGN KEY (workspace_id,source_id) REFERENCES app.sources(workspace_id,id)
);

CREATE TABLE app.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  requested_by uuid NOT NULL,
  company_id uuid,
  kind text NOT NULL CHECK (kind IN ('import','crawl','mapping','descriptions','compatibility','assessment','export')),
  status text NOT NULL CHECK (status IN ('queued','running','completed','partial','failed','cancel_requested','cancelled')),
  input_hash text NOT NULL,
  idempotency_key text NOT NULL,
  payload jsonb NOT NULL,
  total integer NOT NULL DEFAULT 0 CHECK (total >= 0),
  succeeded integer NOT NULL DEFAULT 0 CHECK (succeeded >= 0),
  failed integer NOT NULL DEFAULT 0 CHECK (failed >= 0),
  skipped integer NOT NULL DEFAULT 0 CHECK (skipped >= 0),
  awaiting_review integer NOT NULL DEFAULT 0 CHECK (awaiting_review >= 0),
  budget_usd numeric(12,4) CHECK (budget_usd >= 0),
  lease_until timestamptz,
  last_error jsonb,
  CHECK (succeeded + failed + skipped + awaiting_review <= total),
  UNIQUE (workspace_id,requested_by,kind,idempotency_key),
  FOREIGN KEY (workspace_id,requested_by) REFERENCES app.memberships(workspace_id,id),
  FOREIGN KEY (workspace_id,company_id) REFERENCES app.companies(workspace_id,id)
);

CREATE TABLE app.job_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  job_id uuid NOT NULL,
  item_key text NOT NULL,
  status text NOT NULL CHECK (status IN ('queued','running','succeeded','failed','skipped','awaiting_review','cancelled')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  lease_until timestamptz,
  checkpoint jsonb NOT NULL DEFAULT '{}',
  last_error jsonb,
  UNIQUE (workspace_id,job_id,item_key),
  FOREIGN KEY (workspace_id,job_id) REFERENCES app.jobs(workspace_id,id)
);

CREATE TABLE app.outbox_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  job_id uuid NOT NULL,
  payload jsonb NOT NULL,
  dispatched_at timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  FOREIGN KEY (workspace_id,job_id) REFERENCES app.jobs(workspace_id,id)
);

CREATE TABLE app.ai_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  job_id uuid NOT NULL,
  provider text NOT NULL,
  model_version text NOT NULL,
  prompt_version text NOT NULL,
  schema_version text NOT NULL,
  input_hash text NOT NULL,
  source_refs jsonb NOT NULL DEFAULT '[]',
  output jsonb,
  error jsonb,
  input_tokens integer CHECK (input_tokens >= 0),
  output_tokens integer CHECK (output_tokens >= 0),
  cost_usd numeric(12,6) CHECK (cost_usd >= 0),
  FOREIGN KEY (workspace_id,job_id) REFERENCES app.jobs(workspace_id,id)
);

CREATE TABLE app.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  actor_id uuid,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  request_id uuid NOT NULL,
  change jsonb NOT NULL DEFAULT '{}',
  FOREIGN KEY (workspace_id,actor_id) REFERENCES app.memberships(workspace_id,id)
);

CREATE TABLE app.exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES app.workspaces(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id,id),
  assessment_id uuid,
  relationship_version_id uuid,
  created_by uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('assessment_pdf','assessment_csv','contract_draft')),
  status text NOT NULL CHECK (status IN ('queued','running','ready','failed','expired')),
  object_key text,
  input_snapshot jsonb NOT NULL,
  expires_at timestamptz,
  CHECK ((kind = 'contract_draft' AND relationship_version_id IS NOT NULL AND assessment_id IS NULL)
   OR (kind IN ('assessment_pdf','assessment_csv') AND assessment_id IS NOT NULL AND relationship_version_id IS NULL)),
  FOREIGN KEY (workspace_id,assessment_id) REFERENCES app.assessments(workspace_id,id),
  FOREIGN KEY (workspace_id,relationship_version_id) REFERENCES app.relationship_versions(workspace_id,id),
  FOREIGN KEY (workspace_id,created_by) REFERENCES app.memberships(workspace_id,id)
);

-- Current pointers must reference a revision of the same parent.
ALTER TABLE app.companies ADD FOREIGN KEY (workspace_id,id,current_version)
  REFERENCES app.company_versions(workspace_id,company_id,version) DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE app.relationships ADD FOREIGN KEY (workspace_id,id,current_version)
  REFERENCES app.relationship_versions(workspace_id,relationship_id,version) DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE app.descriptions ADD FOREIGN KEY (workspace_id,id,current_version)
  REFERENCES app.description_versions(workspace_id,description_id,version) DEFERRABLE INITIALLY DEFERRED;
CREATE UNIQUE INDEX company_registration_key ON app.companies
  (workspace_id, upper(trim(registration_jurisdiction)), upper(regexp_replace(registration_number, '\s+', '', 'g')));
CREATE INDEX relationships_buyer ON app.relationships(workspace_id,buyer_id,seller_id);
CREATE INDEX descriptions_company_direction ON app.descriptions(workspace_id,company_id,direction);
CREATE INDEX sources_company ON app.sources(workspace_id,company_id,created_at);
CREATE INDEX history_seller ON app.transactions(workspace_id,seller_id,category_id,issued_on);
CREATE INDEX history_buyer ON app.transactions(workspace_id,buyer_id,category_id,issued_on);
CREATE INDEX jobs_status ON app.jobs(workspace_id,status,created_at);
CREATE INDEX outbox_pending ON app.outbox_events(created_at) WHERE dispatched_at IS NULL;
CREATE INDEX audit_time ON app.audit_events(workspace_id,created_at,id);
CREATE INDEX assessments_owner ON app.assessments(workspace_id,created_by,created_at,id);

ALTER TABLE app.workspaces ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.memberships ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.companies ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.company_assignments ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.company_versions ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.sources ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.evidence_chunks ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.service_categories ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.offerings ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.rulesets ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.pricing_benchmarks ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.relationships ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.relationship_versions ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.descriptions ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.description_versions ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.description_compatibilities ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.assessments ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.assessment_items ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.assessment_results ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.review_decisions ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.history_coverage ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.transactions ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.jobs ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.job_items ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.outbox_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.ai_runs ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.audit_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.exports ENABLE ROW LEVEL SECURITY;

-- No access policies or app-role grants are supplied in this design draft.
REVOKE ALL ON ALL TABLES IN SCHEMA app FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA app FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA app REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA app REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
COMMIT;
