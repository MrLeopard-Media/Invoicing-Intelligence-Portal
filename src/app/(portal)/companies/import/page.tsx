import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import { ImportPanel } from "@/components/import-panel";
export default async function Import() {
  await requireAdmin();
  const { data, error } = await (
    await supabase()
  ).rpc("portal_registration_keys");
  if (error) throw new Error("Could not check existing companies.");
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">COMPANY DIRECTORY</p>
          <h1>Import companies</h1>
          <p>
            Preview the first worksheet or a UTF-8 CSV file. Nothing is saved
            until you confirm.
          </p>
        </div>
        <Link href="/companies" className="button secondary">
          Cancel
        </Link>
      </div>
      <ImportPanel existing={data} />
    </>
  );
}
