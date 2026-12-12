"use client";
import { useActionState, useState } from "react";
import { Building2, Plus, Save, ShieldCheck } from "lucide-react";
import {
  login,
  resetPassword,
  updatePassword,
  saveCompany,
  saveMember,
  inviteMember,
  archiveCompany,
} from "@/app/actions";
import type { Company, CompanyProfile, Member, FormState } from "@/lib/types";
export function Feedback({ state }: { state: FormState }) {
  return (
    <>
      {state.error && (
        <p className="notice danger" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="notice success" role="status">
          {state.success}
        </p>
      )}
    </>
  );
}
export function LoginForm({ configured }: { configured: boolean }) {
  const [reset, setReset] = useState(false);
  const [state, action, pending] = useActionState(
    reset ? resetPassword : login,
    {},
  );
  return (
    <form action={action} className="form-stack">
      <Feedback state={state} />
      <label>
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          maxLength={254}
        />
      </label>
      {!reset && (
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={200}
          />
        </label>
      )}
      <button className="button primary full" disabled={pending || !configured}>
        {pending
          ? "Please wait…"
          : reset
            ? "Send reset link"
            : "Sign in to workspace"}
      </button>
      <button
        type="button"
        className="text-button"
        onClick={() => setReset(!reset)}
      >
        {reset ? "Back to sign in" : "Forgot your password?"}
      </button>
      <p className="muted small">
        Access is by invitation. Contact your administrator if you need an
        account.
      </p>
    </form>
  );
}
export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, {});
  return (
    <form action={action} className="form-stack">
      <Feedback state={state} />
      <label>
        New password
        <input
          name="password"
          type="password"
          minLength={12}
          maxLength={200}
          autoComplete="new-password"
          required
        />
      </label>
      <label>
        Confirm password
        <input
          name="confirm"
          type="password"
          minLength={12}
          maxLength={200}
          autoComplete="new-password"
          required
        />
      </label>
      <button className="button primary" disabled={pending}>
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
const empty: CompanyProfile = {
  legal_name: "",
  registration_number: "",
  registration_jurisdiction: "",
  registered_address: "",
  registered_activities: "",
  website_url: "",
  shop_url: "",
  contact_email: "",
};
export function CompanyForm({ company }: { company?: Company }) {
  const [state, action, pending] = useActionState(
    saveCompany.bind(null, company?.id ?? null, company?.row_version ?? null),
    {},
  );
  const p = company?.profile ?? empty;
  function field(
    name: keyof CompanyProfile,
    label: string,
    options: {
      required?: boolean;
      area?: boolean;
      type?: string;
      placeholder?: string;
      max?: number;
    } = {},
  ) {
    const error = state.fields?.[name];
    const props = {
      name,
      id: name,
      defaultValue: p[name],
      required: options.required,
      maxLength: options.max,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? `${name}-error` : undefined,
      placeholder: options.placeholder,
    };
    return (
      <label className={options.area ? "span-2" : ""}>
        {label}
        {options.required && <span className="required"> *</span>}
        {options.area ? (
          <textarea
            {...props}
            rows={name === "registered_activities" ? 5 : 3}
          />
        ) : (
          <input {...props} type={options.type ?? "text"} />
        )}
        <span id={`${name}-error`} className="field-error">
          {error?.join(" ")}
        </span>
      </label>
    );
  }
  return (
    <form action={action}>
      <Feedback state={state} />
      <section className="panel form-panel">
        <div className="section-heading">
          <Building2 size={20} />
          <div>
            <h2>Legal identity</h2>
            <p>Use the company’s registered details.</p>
          </div>
        </div>
        <div className="form-grid">
          {field("legal_name", "Legal company name", {
            required: true,
            max: 200,
            placeholder: "e.g. Acme Services Ltd",
          })}
          {field("registration_number", "Registration number", {
            required: true,
            max: 100,
          })}
          {field("registration_jurisdiction", "Registration country", {
            required: true,
            max: 2,
            placeholder: "Two-letter code, e.g. CY",
          })}
          {field("contact_email", "Company email", { type: "email", max: 254 })}
          {field("registered_address", "Registered address", {
            required: true,
            area: true,
            max: 2000,
          })}
        </div>
      </section>
      <section className="panel form-panel">
        <div className="section-heading">
          <ShieldCheck size={20} />
          <div>
            <h2>Business context</h2>
            <p>
              Describe the registered scope of activities, then add optional
              links.
            </p>
          </div>
        </div>
        <div className="form-grid">
          {field("registered_activities", "Registered business activities", {
            required: true,
            area: true,
            max: 10000,
          })}
          {field("website_url", "Website URL", {
            type: "url",
            placeholder: "https://",
            max: 2048,
          })}
          {field("shop_url", "Shop or catalog URL", {
            type: "url",
            placeholder: "https://",
            max: 2048,
          })}
        </div>
        <p className="muted small">
          Links are stored for later ingestion. Website crawling and catalog
          uploads are part of the next milestone.
        </p>
      </section>
      <div className="form-footer">
        <span className="muted small">
          Every saved change creates a revision and audit entry.
        </span>
        <button className="button primary" disabled={pending}>
          <Save size={16} />
          {pending
            ? "Saving company…"
            : company
              ? "Save changes"
              : "Create company"}
        </button>
      </div>
    </form>
  );
}
export function ArchiveButton({ company }: { company: Company }) {
  const [state, action, pending] = useActionState(
    archiveCompany.bind(
      null,
      company.id,
      company.row_version,
      !company.archived_at,
    ),
    {},
  );
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            company.archived_at
              ? "Restore this company?"
              : "Archive this company? Standard users will lose access; history is preserved.",
          )
        )
          event.preventDefault();
      }}
    >
      <Feedback state={state} />
      <button className="button secondary" disabled={pending}>
        {pending
          ? "Updating…"
          : company.archived_at
            ? "Restore company"
            : "Archive company"}
      </button>
    </form>
  );
}
export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, {});
  return (
    <form action={action} className="invite-form">
      <Feedback state={state} />
      <label>
        Email address
        <input
          name="email"
          type="email"
          required
          placeholder="colleague@company.com"
        />
      </label>
      <label>
        Role
        <select name="role" defaultValue="user">
          <option value="user">Standard user</option>
          <option value="admin">Administrator</option>
        </select>
      </label>
      <button className="button primary" disabled={pending}>
        <Plus size={16} />
        {pending ? "Sending…" : "Send invitation"}
      </button>
    </form>
  );
}
export function MemberForm({
  member,
  companies,
  assigned,
}: {
  member: Member;
  companies: { id: string; legal_name: string }[];
  assigned: string[];
}) {
  const [state, action, pending] = useActionState(
    saveMember.bind(null, member.id, member.row_version),
    {},
  );
  return (
    <details className="member-row">
      <summary>
        <div className="avatar">{member.email.slice(0, 2).toUpperCase()}</div>
        <div className="grow">
          <strong>{member.display_name || member.email}</strong>
          <p className="muted small">{member.email}</p>
        </div>
        <span className={`badge ${member.active ? "green" : "gray"}`}>
          {member.active ? "Active" : "Disabled"}
        </span>
        <span className="badge">
          {member.role === "admin" ? "Administrator" : "Standard user"}
        </span>
      </summary>
      <form action={action} className="member-editor">
        <Feedback state={state} />
        <div className="form-grid">
          <label>
            Workspace role
            <select name="role" defaultValue={member.role}>
              <option value="user">Standard user</option>
              <option value="admin">Administrator</option>
            </select>
          </label>
          <label className="check">
            <input
              name="active"
              type="checkbox"
              defaultChecked={member.active}
            />
            Account enabled
          </label>
        </div>
        <fieldset>
          <legend>Assigned companies</legend>
          <p className="muted small">
            Administrators can access every company. Standard users see only
            their assignments.
          </p>
          <div className="assignment-grid">
            {companies.length ? (
              companies.map((c) => (
                <label className="check" key={c.id}>
                  <input
                    type="checkbox"
                    name="companies"
                    value={c.id}
                    defaultChecked={assigned.includes(c.id)}
                  />
                  {c.legal_name}
                </label>
              ))
            ) : (
              <p className="muted">
                Create a company to start assigning access.
              </p>
            )}
          </div>
        </fieldset>
        <button className="button primary" disabled={pending}>
          {pending ? "Saving…" : "Save access"}
        </button>
      </form>
    </details>
  );
}
