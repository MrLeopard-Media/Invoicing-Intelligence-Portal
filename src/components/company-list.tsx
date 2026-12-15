import Link from "next/link";
import { Building2, Plus, Search, Globe2, ChevronRight } from "lucide-react";
import type { CompanyList, Context } from "@/lib/types";
export function CompanyDirectory({
  list,
  context,
  search = "",
  status = "active",
  preview = false,
}: {
  list: CompanyList;
  context: Context;
  search?: string;
  status?: string;
  preview?: boolean;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR COMPANY NETWORK</p>
          <h1>
            Companies<span className="count-pill">{list.total}</span>
          </h1>
          <p>
            One place for every entity, its activities, and its business
            context.
          </p>
        </div>
        {context.member.role === "admin" && !preview && (
          <div className="heading-actions">
            <Link className="button secondary" href="/companies/import">
              Import file
            </Link>
            <Link className="button primary" href="/companies/new">
              <Plus size={17} />
              Add company
            </Link>
          </div>
        )}
      </div>
      <div className="directory-stats">
        <div>
          <span className="metric-icon">
            <Building2 size={21} />
          </span>
          <div>
            <strong>{list.total}</strong>
            <span>
              {status === "archived"
                ? "Archived entities"
                : "Companies in this view"}
            </span>
          </div>
        </div>
        <div>
          <span className="metric-icon violet">
            <ShieldIcon />
          </span>
          <div>
            <strong>
              {context.member.role === "admin"
                ? "Full workspace"
                : "Assigned only"}
            </strong>
            <span>Your access scope</span>
          </div>
        </div>
        <div>
          <span className="metric-icon amber">
            <Globe2 size={21} />
          </span>
          <div>
            <strong>Evidence first</strong>
            <span>Registered company context</span>
          </div>
        </div>
      </div>
      <section className="panel directory-panel">
        <div className="panel-toolbar">
          <div>
            <h2>Company directory</h2>
            <p>Registered entities in your workspace</p>
          </div>
          <form
            className="filter-form"
            action={preview ? "/preview" : "/companies"}
          >
            <div className="search-box">
              <Search size={17} />
              <input
                disabled={preview}
                aria-label="Search companies"
                name="q"
                defaultValue={search}
                placeholder="Search name or registration…"
                maxLength={200}
              />
            </div>
            {context.member.role === "admin" && (
              <select
                disabled={preview}
                aria-label="Company status"
                name="status"
                defaultValue={status}
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
                <option value="all">All companies</option>
              </select>
            )}
            <button disabled={preview} className="button secondary">
              Search
            </button>
          </form>
        </div>
        {list.data.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Registration</th>
                  <th>Jurisdiction</th>
                  <th>Status</th>
                  <th>Profile</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="company-cell">
                        <span className="company-logo">
                          {c.legal_name
                            .split(" ")
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join("")}
                        </span>
                        <div>
                          <Link
                            href={preview ? "/preview" : `/companies/${c.id}`}
                            className="company-name"
                          >
                            {c.legal_name}
                          </Link>
                          <span>
                            {c.profile.contact_email ||
                              "No contact email added"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="mono">{c.registration_number}</td>
                    <td>
                      <span className="country-label">
                        <Globe2 size={14} />
                        {c.registration_jurisdiction}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${c.archived_at ? "gray" : "green"}`}
                      >
                        {c.archived_at ? "Archived" : "Active"}
                      </span>
                    </td>
                    <td>
                      <span className="revision-label">
                        Revision {c.row_version}
                      </span>
                    </td>
                    <td>
                      <Link
                        href={preview ? "/preview" : `/companies/${c.id}`}
                        className="icon-button"
                        aria-label={`View ${c.legal_name}`}
                      >
                        <ChevronRight size={18} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <Building2 size={30} />
            </div>
            <h3>
              {search
                ? "No matching companies"
                : "Your company network starts here"}
            </h3>
            <p>
              {search
                ? "Try another name or registration number."
                : context.member.role === "admin"
                  ? "Add the first company to build a clear picture of your business network."
                  : "Your administrator will assign companies to your account."}
            </p>
            {context.member.role === "admin" && !search && (
              <Link href="/companies/new" className="button primary">
                <Plus size={16} />
                Add your first company
              </Link>
            )}
          </div>
        )}
        <div className="table-footer">
          <span>
            {list.total === 0
              ? "No companies"
              : `Showing ${(list.page - 1) * 25 + 1}–${Math.min(list.page * 25, list.total)} of ${list.total} companies`}
          </span>
          <div className="pagination">
            {list.page > 1 && (
              <Link
                className="button secondary"
                href={`/companies?q=${encodeURIComponent(search)}&status=${status}&page=${list.page - 1}`}
              >
                Previous
              </Link>
            )}
            {list.page * 25 < list.total && (
              <Link
                className="button secondary"
                href={`/companies?q=${encodeURIComponent(search)}&status=${status}&page=${list.page + 1}`}
              >
                Next
              </Link>
            )}
          </div>
        </div>
      </section>
      <div className="context-note">
        <span className="note-icon">i</span>
        <div>
          <strong>Profile revisions affect service mappings.</strong>
          <p>
            After a profile changes, review its existing mappings before using
            them again.
          </p>
        </div>
      </div>
    </>
  );
}
function ShieldIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M12 3 3 7v6c0 5 9 9 9 9s9-4 9-9V7l-9-4Z" />
      <path d="m8 12 3 3 5-6" />
    </svg>
  );
}
