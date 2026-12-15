import { companySchema } from "./validation";
import type { CompanyProfile } from "./types";
export const columns = Object.keys(
  companySchema.shape,
) as (keyof CompanyProfile)[];
export function registrationKey(
  p: Pick<CompanyProfile, "registration_jurisdiction" | "registration_number">,
) {
  return (
    p.registration_jurisdiction.trim().toUpperCase() +
    ":" +
    p.registration_number.replace(/\s/g, "").toUpperCase()
  );
}
export function mapColumns(headers: string[]) {
  const normalized = headers.map((h) =>
    h
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_"),
  );
  const aliases = [
    ["company_name", "company", "name"],
    ["registration", "reg_no", "company_number"],
    ["country", "jurisdiction", "country_code"],
    ["address"],
    ["activities", "business_activities"],
    ["website"],
    ["shop"],
    ["email"],
  ];
  return columns.map((name, i) =>
    normalized.findIndex((h) => h === name || aliases[i].includes(h)),
  );
}
export function previewRows(
  rows: string[][],
  mapping: number[],
  existing: string[],
) {
  const seen = new Set(existing);
  return rows.map((row, index) => {
    const profile = Object.fromEntries(
      columns.map((name, i) => [name, row[mapping[i]]?.trim() ?? ""]),
    ) as CompanyProfile;
    const result = companySchema.safeParse(profile);
    let issue = "";
    if (!result.success)
      issue = result.error.issues
        .map((i) => i.path.join(".").replaceAll("_", " ") + ": " + i.message)
        .join(" · ");
    else if (seen.has(registrationKey(result.data)))
      issue = "Duplicate registration in file or workspace.";
    else seen.add(registrationKey(result.data));
    return {
      row: index + 2,
      profile: result.success ? result.data : profile,
      issue,
    };
  });
}
