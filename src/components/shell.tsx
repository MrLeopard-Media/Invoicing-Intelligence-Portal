import { demoMode } from "@/lib/config";
import { Layers3, LogOut, ChevronRight } from "lucide-react";
import { logout } from "@/app/actions";
import { Navigation } from "./navigation";
import type { Context } from "@/lib/types";
export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Layers3 size={22} />
      </span>
      <div>
        interlink<span>INVOICING INTELLIGENCE</span>
      </div>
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
        <Brand />
        <div className="workspace-chip">
          <span className="workspace-icon">{context.workspace.name[0]}</span>
          <div>
            <strong>{context.workspace.name}</strong>
            <span>Company workspace</span>
          </div>
        </div>
        <p className="nav-label">WORKSPACE</p>
        <Navigation admin={context.member.role === "admin"} preview={preview} />
        <div className="sidebar-bottom">
          <div className="user-block">
            <div className="avatar">
              {context.member.email.slice(0, 2).toUpperCase()}
            </div>
            <div className="grow">
              <strong>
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
            Workspace
            <ChevronRight size={14} />
            <strong>Company intelligence</strong>
          </div>
          <div className="topbar-right">
            <span className="environment">
              {preview
                ? "SAMPLE PREVIEW"
                : context.member.role === "admin"
                  ? "ADMINISTRATOR"
                  : "MEMBER"}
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
              synthetic. Supabase setup is pending.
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
          Interlink <span>Company intelligence, with context.</span>
        </footer>
      </div>
    </div>
  );
}
