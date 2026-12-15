import { ThemeSwitch } from "@/components/theme";
import Link from "next/link";
export default function NotFound() {
  return (
    <main className="standalone">
      <div className="appearance">
        <ThemeSwitch />
      </div>
      <h1>This page isn’t available.</h1>
      <p>It may have moved, or your account may not have access.</p>
      <Link className="button primary" href="/dashboard">
        Back to workspace
      </Link>
    </main>
  );
}
