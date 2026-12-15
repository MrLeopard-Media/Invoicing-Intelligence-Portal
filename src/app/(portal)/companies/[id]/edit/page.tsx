import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import { CompanyForm } from "@/components/forms";
import type { Company } from "@/lib/types";
export default async function EditCompany({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await (
    await supabase()
  ).rpc("portal_company", { p_id: id });
  if (error) throw new Error("Could not load company");
  if (!data) notFound();
  const c = data as Company;
  return (
    <>
      <Link className="text-link" href={`/companies/${id}`}>
        Back to company
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Company profile</p>
          <h1>Edit {c.legal_name}</h1>
          <p>Save a new revision of the company’s registered details.</p>
        </div>
      </div>
      {c.archived_at ? (
        <p className="notice">Restore this company before editing.</p>
      ) : (
        <div className="form-width">
          <CompanyForm company={c} />
        </div>
      )}
    </>
  );
}
