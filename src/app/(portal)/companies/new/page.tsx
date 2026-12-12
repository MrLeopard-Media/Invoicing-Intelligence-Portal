import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { CompanyForm } from "@/components/forms";
export default async function NewCompany() {
  await requireAdmin();
  return (
    <>
      <Link className="text-link" href="/companies">
        Company directory
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">GROW YOUR NETWORK</p>
          <h1>Add a company</h1>
          <p>
            Create a registered entity profile. Required fields are marked with
            an asterisk.
          </p>
        </div>
      </div>
      <div className="form-width">
        <CompanyForm />
      </div>
    </>
  );
}
