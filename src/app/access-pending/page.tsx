import { ThemeSwitch } from "@/components/theme";
import { logout } from "@/app/actions";
export default function Pending() {
  return (
    <main className="standalone">
      <div className="appearance">
        <ThemeSwitch />
      </div>
      <section className="panel auth-card">
        <p className="eyebrow">Workspace access</p>
        <h1>Your account needs an invitation.</h1>
        <p>
          Ask your administrator to enable your membership or send an invitation
          to the email you used to sign in.
        </p>
        <form action={logout}>
          <button className="button primary">Sign out</button>
        </form>
      </section>
    </main>
  );
}
