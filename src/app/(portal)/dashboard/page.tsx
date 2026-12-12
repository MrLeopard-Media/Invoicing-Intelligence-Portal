import Link from "next/link";
import {
  Building2,
  Plus,
  ShieldCheck,
  FileCheck2,
  Layers3,
} from "lucide-react";
import { requireContext } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import type { CompanyList } from "@/lib/types";
export default async function Dashboard() {
  const context = await requireContext();
  const { data, error } = await (await supabase()).rpc("portal_list_companies");
  if (error) throw new Error("Could not load companies");
  const list = data as CompanyList;
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">WORKSPACE OVERVIEW</p>
          <h1>A clearer view of your companies.</h1>
          <p>Build the foundation for informed inter-company decisions.</p>
        </div>
        <Link className="button secondary" href="/companies">
          View directory
        </Link>
      </div>
      <section className="welcome-panel">
        <div>
          <span className="badge light">FOUNDATION RELEASE</span>
          <h2>
            Your network.
            <br />
            Connected by context.
          </h2>
          <p>
            Bring your entities into one workspace. Keep company profiles
            accurate and give your team the access they need.
          </p>
          <Link
            href={
              context.member.role === "admin" ? "/companies/new" : "/companies"
            }
            className="button white"
          >
            <Plus size={17} />
            {context.member.role === "admin"
              ? "Add a company"
              : "Explore companies"}
          </Link>
        </div>
        <div className="network-art" aria-hidden="true">
          <div className="network-ring" />
          <span className="node center">
            <Layers3 size={33} />
          </span>
          <span className="node n1">
            <Building2 />
          </span>
          <span className="node n2">
            <ShieldCheck />
          </span>
          <span className="node n3">
            <FileCheck2 />
          </span>
          <span className="node n4">
            <Building2 />
          </span>
        </div>
      </section>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-toolbar">
            <div>
              <h2>Recent companies</h2>
              <p>
                {list.total} active {list.total === 1 ? "entity" : "entities"}{" "}
                visible to you
              </p>
            </div>
            <Link href="/companies" className="text-link">
              View all
            </Link>
          </div>
          {list.data.length ? (
            <div className="recent-list">
              {list.data.slice(0, 5).map((c) => (
                <Link href={`/companies/${c.id}`} key={c.id}>
                  <span className="company-logo">
                    {c.legal_name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="grow">
                    <strong>{c.legal_name}</strong>
                    <span>
                      {c.registration_number} · {c.registration_jurisdiction}
                    </span>
                  </div>
                  <span className="badge green">Active</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              <Building2 size={28} />
              <h3>No companies yet</h3>
              <p>
                {context.member.role === "admin"
                  ? "Start by adding a registered legal entity."
                  : "Companies will appear when your administrator assigns them."}
              </p>
            </div>
          )}
        </section>
        <section className="panel next-panel">
          <p className="eyebrow">WHAT’S AVAILABLE</p>
          <h2>A secure starting point</h2>
          <ul className="feature-list">
            <li>
              <ShieldCheck size={18} />
              <div>
                <strong>Controlled access</strong>
                <span>Administrator and company-scoped user roles</span>
              </div>
            </li>
            <li>
              <Building2 size={18} />
              <div>
                <strong>Company management</strong>
                <span>Registered profiles, revisions and archival</span>
              </div>
            </li>
            <li>
              <FileCheck2 size={18} />
              <div>
                <strong>Accountable changes</strong>
                <span>Audit entries for every company and access change</span>
              </div>
            </li>
          </ul>
          <div className="up-next">
            <span>Next milestone</span>
            <p>
              Catalog ingestion, relationship mapping and AI assessment
              workflows.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
