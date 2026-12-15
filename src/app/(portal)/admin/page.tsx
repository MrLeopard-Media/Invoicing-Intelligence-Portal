import { BillingHistory } from "@/components/history-import";
import { demoMode } from "@/lib/config";
import { requireAdmin } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import { InviteForm, MemberForm } from "@/components/forms";
import type { AdminData } from "@/lib/types";
export default async function Administration() {
  await requireAdmin();
  const { data, error } = await (await supabase()).rpc("portal_admin_data");
  if (error) throw new Error("Could not load administration");
  const d = data as AdminData;
  const history = await (await supabase()).rpc("portal_history");
  if (history.error) throw new Error("Cannot load history.");
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">WORKSPACE MANAGEMENT</p>
          <h1>Administration</h1>
          <p>The right access, for the right people.</p>
        </div>
        <span className="badge">Administrator access</span>
      </div>
      <BillingHistory summary={history.data} />
      <section className="panel detail-panel">
        <h2>Invite a team member</h2>
        <p>
          Send an invitation, then assign companies once their account is
          active.
        </p>
        {demoMode() ? (
          <p className="notice">
            Invitations are disabled in this sample workspace.
          </p>
        ) : (
          <InviteForm />
        )}
      </section>
      <section className="panel">
        <div className="panel-toolbar">
          <div>
            <h2>
              Team members{" "}
              <span className="count-pill">{d.members.length}</span>
            </h2>
            <p>Expand a member to manage their role and company access.</p>
          </div>
        </div>
        {d.members.map((m) => (
          <MemberForm
            key={`${m.id}-${m.row_version}`}
            member={m}
            companies={d.companies}
            assigned={d.assignments
              .filter((a) => a.membership_id === m.id)
              .map((a) => a.company_id)}
          />
        ))}
      </section>
      {d.invitations.length > 0 && (
        <section className="panel detail-panel">
          <h2>Pending invitations</h2>
          <p className="muted">
            A saved invitation does not confirm email delivery. Use the form
            above to retry delivery if needed.
          </p>
          {d.invitations.map((i) => (
            <div className="pending-invite" key={i.id}>
              <strong>{i.email}</strong>
              <span>{i.role}</span>
              <span className="badge">
                {new Date(i.expires_at) < new Date()
                  ? "Expired"
                  : "Awaiting acceptance"}
              </span>
            </div>
          ))}
        </section>
      )}
      <section className="panel">
        <div className="panel-toolbar">
          <div>
            <h2>Recent audit activity</h2>
            <p>The most recent 50 changes in your workspace.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Resource</th>
                <th>Recorded at (Dhaka)</th>
              </tr>
            </thead>
            <tbody>
              {d.audit.map((a) => (
                <tr key={a.id}>
                  <td>
                    <span className="audit-label">
                      {a.action.replaceAll(".", " / ")}
                    </span>
                  </td>
                  <td>{a.entity_type}</td>
                  <td>
                    {new Intl.DateTimeFormat("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Dhaka",
                    }).format(new Date(a.created_at))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
