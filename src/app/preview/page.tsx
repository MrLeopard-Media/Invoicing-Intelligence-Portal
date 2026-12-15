import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { CompanyDirectory } from "@/components/company-list";
import type { Context, Company } from "@/lib/types";
export const dynamic = "force-dynamic";
export default function Preview() {
  if (process.env.NODE_ENV === "production") notFound();
  const context: Context = {
    workspace: { id: "preview", name: "MRLEOPARD Workspace" },
    member: {
      id: "preview",
      workspace_id: "preview",
      user_id: "preview",
      email: "demo@example.com",
      display_name: "Sample administrator",
      role: "admin",
      active: true,
      row_version: 1,
      created_at: "",
    },
  };
  const companies: Company[] = [
    [
      "Aster Digital Services",
      "HE 410782",
      "CY",
      "Software development and technology consulting",
    ],
    ["Northline Commerce", "08124961", "GB", "Wholesale and retail commerce"],
    [
      "Meridian Advisory",
      "HE 398211",
      "CY",
      "Business and management consulting",
    ],
    [
      "Forma Creative Studio",
      "DE 329147",
      "DE",
      "Design and creative production",
    ],
    [
      "Atlas Operations",
      "HE 402596",
      "CY",
      "Administrative and operational support",
    ],
  ].map(([name, reg, country, activities], i) => ({
    id: String(i),
    legal_name: name,
    registration_number: reg,
    registration_jurisdiction: country,
    profile: {
      legal_name: name,
      registration_number: reg,
      registration_jurisdiction: country,
      registered_address: "Synthetic example address",
      registered_activities: activities,
      contact_email: `office@${name.split(" ")[0].toLowerCase()}.example`,
      website_url: "",
      shop_url: "",
    },
    row_version: (i % 3) + 1,
    archived_at: null,
    created_at: "2026-12-12T12:00:00Z",
    updated_at: "2026-12-12T12:00:00Z",
  }));
  return (
    <Shell context={context} preview>
      <CompanyDirectory
        context={context}
        list={{ data: companies, total: 5, page: 1, page_size: 25 }}
        preview
      />
    </Shell>
  );
}
