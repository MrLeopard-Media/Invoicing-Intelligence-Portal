import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Pencil, Building2, History } from "lucide-react";
import { requireContext } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import { ArchiveButton } from "@/components/forms";
import type { Company } from "@/lib/types";
export default async function CompanyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const context = await requireContext(),
    { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await (
    await supabase()
  ).rpc("portal_company", { p_id: id });
  if (error) throw new Error("Could not load company");
  if (!data) notFound();
  const c = data as Company;
  const saved = (await searchParams).saved === "1";
  return (
    <>
      <Link href="/companies" className="text-link">
        Company directory
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Company profile</p>
          <h1>{c.legal_name}</h1>
          <p>
            {c.registration_number} · {c.registration_jurisdiction} · Revision{" "}
            {c.row_version}
          </p>
        </div>
        <div className="heading-actions">
          {!c.archived_at && (
            <Link className="button secondary" href={"/services?company=" + id}>
              Service network
            </Link>
          )}
          <span className={`badge ${c.archived_at ? "gray" : "green"}`}>
            {c.archived_at ? "Archived" : "Active"}
          </span>
          {context.member.role === "admin" && !c.archived_at && (
            <Link className="button primary" href={`/companies/${id}/edit`}>
              <Pencil size={16} />
              Edit company
            </Link>
          )}
        </div>
      </div>
      {saved && (
        <p role="status" className="notice success">
          Company saved. A profile revision and audit entry were recorded.
        </p>
      )}
      <div className="detail-grid">
        <section className="panel detail-panel">
          <div className="section-heading">
            <Building2 size={21} />
            <h2>Registered details</h2>
          </div>
          <dl>
            <dt>Registration number</dt>
            <dd>{c.registration_number}</dd>
            <dt>Jurisdiction</dt>
            <dd>{c.registration_jurisdiction}</dd>
            <dt>Registered address</dt>
            <dd className="preserve">{c.profile.registered_address}</dd>
            <dt>Business activities</dt>
            <dd className="preserve">{c.profile.registered_activities}</dd>
            <dt>Contact email</dt>
            <dd>{c.profile.contact_email || "Not provided"}</dd>
            <dt>Website</dt>
            <dd>{c.profile.website_url || "Not provided"}</dd>
            <dt>Shop / catalog</dt>
            <dd>{c.profile.shop_url || "Not provided"}</dd>
          </dl>
        </section>
        <aside>
          <section className="panel detail-panel">
            <div className="section-heading">
              <History size={20} />
              <h2>Profile history</h2>
            </div>
            <ol className="timeline">
              {c.versions?.map((v) => (
                <li key={v.id}>
                  <strong>Revision {v.version}</strong>
                  <span>
                    {new Intl.DateTimeFormat("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Dhaka",
                    }).format(new Date(v.created_at))}{" "}
                    (Dhaka)
                  </span>
                  <details>
                    <summary>View saved profile</summary>
                    <dl>
                      <dt>Legal name</dt>
                      <dd>{v.profile.legal_name}</dd>
                      <dt>Registered address</dt>
                      <dd>{v.profile.registered_address}</dd>
                      <dt>Activities</dt>
                      <dd>{v.profile.registered_activities}</dd>
                    </dl>
                  </details>
                </li>
              ))}
            </ol>
          </section>
          {context.member.role === "admin" && (
            <section className="panel detail-panel">
              <h2>Record management</h2>
              <p>
                Archiving preserves history and removes the company from
                standard users’ views.
              </p>
              <ArchiveButton company={c} />
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
