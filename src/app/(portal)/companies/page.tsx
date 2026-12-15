import { requireContext } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import { CompanyDirectory } from "@/components/company-list";
import type { CompanyList } from "@/lib/types";
export default async function Companies({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    imported?: string;
  }>;
}) {
  const context = await requireContext(),
    params = await searchParams;
  const search = (typeof params.q === "string" ? params.q : "").slice(0, 200),
    status =
      ["all", "archived"].includes(params.status ?? "") &&
      context.member.role === "admin"
        ? params.status!
        : "active";
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(params.page ?? "1") || 1),
  );
  const { data, error } = await (
    await supabase()
  ).rpc("portal_list_companies", {
    p_search: search,
    p_status: status,
    p_page: page,
  });
  if (error) throw new Error("Could not load directory");
  return (
    <>
      {context.member.role === "admin" &&
        /^\d{1,3}$/.test(params.imported ?? "") && (
          <p role="status" className="notice success">
            {params.imported} companies imported.
          </p>
        )}
      <CompanyDirectory
        list={data as CompanyList}
        context={context}
        search={search}
        status={status}
      />
    </>
  );
}
