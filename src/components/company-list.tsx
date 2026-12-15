import Link from "next/link";
import {
  Building2,
  Plus,
  Search,
  Globe2,
  ChevronRight,
  Info,
} from "lucide-react";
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
          <h1>
            Companies<span className="count-pill">{list.total}</span>
          </h1>
          <p>
            {context.member.role === "admin"
              ? "All workspace companies"
              : "Companies assigned to you"}{" "}
            · Registration details and profile revisions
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
      <section className="panel directory-panel">
        <div className="panel-toolbar">
          <div>
            <h2>Company directory</h2>
            <p>
              {status === "archived"
                ? "Archived companies"
                : status === "all"
                  ? "Active and archived companies"
                  : "Active companies"}
            </p>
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
                placeholder="Name or registration"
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
            <table role="table" aria-label="Company directory">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader">Company</th>
                  <th role="columnheader">Registration</th>
                  <th role="columnheader">Jurisdiction</th>
                  <th role="columnheader">Status</th>
                  <th role="columnheader">Profile</th>
                  <th role="columnheader">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {list.data.map((c) => (
                  <tr role="row" key={c.id}>
                    <td role="cell">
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
                    <td role="cell" className="mono">
                      {c.registration_number}
                    </td>
                    <td role="cell">
                      <span className="country-label">
                        <Globe2 size={14} />
                        {c.registration_jurisdiction}
                      </span>
                    </td>
                    <td role="cell">
                      <span
                        className={`badge ${c.archived_at ? "gray" : "green"}`}
                      >
                        {c.archived_at ? "Archived" : "Active"}
                      </span>
                    </td>
                    <td role="cell">
                      <span className="revision-label">
                        Revision {c.row_version}
                      </span>
                    </td>
                    <td role="cell">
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
              {search ? "No matching companies" : "No companies in this view"}
            </h3>
            <p>
              {search
                ? "Try another name or registration number."
                : context.member.role === "admin"
                  ? "Add a company or change the status filter."
                  : "Your administrator will assign companies to your account."}
            </p>
            {context.member.role === "admin" && !search && (
              <Link href="/companies/new" className="button primary">
                <Plus size={16} />
                Add company
              </Link>
            )}
          </div>
        )}
        <div className="table-footer">
          <span>
            {list.total === 0
              ? "No companies"
              : list.total === 1
                ? "1 company"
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
        <Info aria-hidden="true" />
        <div>
          <strong>Profile changes affect service mappings</strong>
          <p>
            After a profile changes, review its existing mappings before using
            them again.
          </p>
        </div>
      </div>
    </>
  );
}
