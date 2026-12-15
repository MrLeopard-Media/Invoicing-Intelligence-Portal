"use client";
import { ThemeSwitch } from "@/components/theme";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="standalone">
      <div className="appearance">
        <ThemeSwitch />
      </div>
      <div className="panel">
        <p className="eyebrow">Connection interrupted</p>
        <h1>We couldn’t load your workspace.</h1>
        <p>
          Your changes may not have completed. Check the connection and try
          again.
        </p>
        <button className="button primary" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
