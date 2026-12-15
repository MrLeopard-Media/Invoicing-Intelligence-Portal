import { demoMode } from "@/lib/config";
import { Building2, LogOut, ShieldCheck } from "lucide-react";
import { logout } from "@/app/actions";
import { Navigation } from "./navigation";
import type { Context } from "@/lib/types";
export function Brand() {
  return (
    <div className="brand">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M16 1 31 9 16 17 1 9Z" />
        <path opacity=".83" d="M1 16l5-2.67L16 18.67l10-5.34L31 16l-15 8Z" />
        <path
          fill="var(--teal)"
          d="M1 23l5-2.67L16 25.67l10-5.34L31 23l-15 8Z"
        />
      </svg>
      <span>interlink</span>
    </div>
  );
}
export function Shell({
  context,
  children,
  preview = false,
}: {
  context: Context;
  children: React.ReactNode;
  preview?: boolean;
}) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <Navigation
          brand={<Brand />}
          admin={context.member.role === "admin"}
          preview={preview}
        />
        <div className="sidebar-bottom">
          <div className="user-block">
            <div className="avatar">
              {context.member.email.slice(0, 2).toUpperCase()}
            </div>
            <div className="grow">
              <strong title={context.member.email}>
                {context.member.display_name || context.member.email}
              </strong>
              <span>
                {context.member.role === "admin"
                  ? "Administrator"
                  : "Standard user"}
              </span>
            </div>
            {!preview && (
              <form action={logout}>
                <button className="icon-button" aria-label="Sign out">
                  <LogOut size={18} />
                </button>
              </form>
            )}
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            <Building2 />
            <strong>{context.workspace.name}</strong>
          </div>
          <div className="topbar-right">
            <span className="environment">
              <ShieldCheck />
              {preview
                ? "Sample preview"
                : context.member.role === "admin"
                  ? "Administrator"
                  : "Member"}
            </span>
            {!preview && (
              <form className="mobile-only" action={logout}>
                <button aria-label="Sign out" className="icon-button">
                  <LogOut size={18} />
                </button>
              </form>
            )}
          </div>
        </header>
        <main id="main" className="main-content">
          {preview && (
            <div className="notice preview-notice">
              Read-only design preview · All companies and figures below are
              synthetic.
            </div>
          )}
          {demoMode() && (
            <div className="notice preview-notice">
              Local demo · Synthetic records only. Changes reset when the demo
              stops.
            </div>
          )}
          {children}
        </main>
        <footer className="app-footer">
          Interlink <span>Inter-company invoicing</span>
        </footer>
      </div>
    </div>
  );
}
