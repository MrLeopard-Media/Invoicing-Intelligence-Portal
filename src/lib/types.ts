export type Role = "admin" | "user";
export type Member = {
  id: string;
  workspace_id: string;
  user_id: string;
  email: string;
  display_name: string;
  role: Role;
  active: boolean;
  row_version: number;
  created_at: string;
};
export type Context = {
  member: Member;
  workspace: { id: string; name: string };
};
export type CompanyProfile = {
  legal_name: string;
  registration_number: string;
  registration_jurisdiction: string;
  registered_address: string;
  registered_activities: string;
  website_url: string;
  shop_url: string;
  contact_email: string;
};
export type Company = {
  id: string;
  legal_name: string;
  registration_number: string;
  registration_jurisdiction: string;
  profile: CompanyProfile;
  row_version: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  versions?: {
    id: string;
    version: number;
    created_at: string;
    profile: CompanyProfile;
  }[];
};
export type CompanyList = {
  data: Company[];
  total: number;
  page: number;
  page_size: number;
};
export type AdminData = {
  members: Member[];
  invitations: { id: string; email: string; role: Role; expires_at: string }[];
  assignments: { membership_id: string; company_id: string }[];
  companies: { id: string; legal_name: string }[];
  audit: {
    id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    created_at: string;
  }[];
};
export type FormState = {
  error?: string;
  success?: string;
  fields?: Record<string, string[]>;
};
