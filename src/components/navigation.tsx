"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Building2,
  Network,
  ClipboardCheck,
  LayoutDashboard,
  ShieldCheck,
  ArrowUpRight,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Upload,
  Search,
  X,
  KeyRound,
} from "lucide-react";
import { ThemeSwitch } from "./theme";

const sections = [
  {
    id: "overview",
    href: "/dashboard",
    label: "Overview",
    short: "Home",
    Icon: LayoutDashboard,
  },
  {
    id: "companies",
    href: "/companies",
    label: "Companies",
    short: "Companies",
    Icon: Building2,
  },
  {
    id: "services",
    href: "/services",
    label: "Service network",
    short: "Services",
    Icon: Network,
  },
  {
    id: "checks",
    href: "/checks",
    label: "Invoice checks",
    short: "Checks",
    Icon: ClipboardCheck,
  },
  {
    id: "admin",
    href: "/admin",
    label: "Admin",
    short: "Admin",
    Icon: ShieldCheck,
  },
] as const;

export type Section = (typeof sections)[number]["id"];
type Sample = { active: Section; go: (id: Section) => void; start: () => void };

export function Navigation({
  admin,
  preview = false,
  sample,
  brand,
}: {
  admin: boolean;
  preview?: boolean;
  sample?: Sample;
  brand: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [modifier, setModifier] = useState("Ctrl");
  const [compact, setCompact] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const items = sections.filter((item) => admin || item.id !== "admin");
  const current = items.findIndex((item) =>
    sample
      ? sample.active === item.id
      : preview
        ? item.id === "companies"
        : pathname === item.href || pathname.startsWith(item.href + "/"),
  );
  const commands = [
    ...items.map(({ id, label, Icon, href }) => ({
      label,
      Icon,
      run: () => (sample ? sample.go(id) : router.push(href)),
    })),
    {
      label: "New invoice check",
      Icon: Plus,
      run: () => (sample ? sample.start() : router.push("/checks/new")),
    },
    ...(!sample && admin
      ? [
          {
            label: "Add company",
            Icon: Building2,
            run: () => router.push("/companies/new"),
          },
          {
            label: "Import companies",
            Icon: Upload,
            run: () => router.push("/companies/import"),
          },
        ]
      : []),
    ...(!sample
      ? [
          {
            label: "Change password",
            Icon: KeyRound,
            run: () => router.push("/account/password"),
          },
        ]
      : []),
  ].filter((c) => c.label.toLowerCase().includes(query.trim().toLowerCase()));

  function open() {
    setQuery("");
    setSelected(0);
    dialog.current?.showModal();
    input.current?.focus();
  }
  function execute(index: number) {
    if (!commands[index]) return;
    dialog.current?.close();
    commands[index].run();
  }
  useEffect(() => {
    if (preview) return;
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setModifier("⌘");
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [preview]);
  const toggleLabel = compact ? "Expand navigation" : "Collapse navigation";
  return (
    <>
      <div className="rail-head" data-compact={compact}>
        {brand}
        <button
          className="icon-button rail-toggle"
          type="button"
          title={toggleLabel}
          aria-label={toggleLabel}
          aria-expanded={!compact}
          onClick={() => setCompact(!compact)}
        >
          {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
        {!preview && (
          <button
            className="jump"
            type="button"
            onClick={open}
            title="Quick menu"
            aria-label="Quick menu"
            aria-haspopup="dialog"
            aria-keyshortcuts="Meta+k Control+k"
          >
            <Search />
            <span>Quick menu</span>
            <kbd>{modifier} K</kbd>
          </button>
        )}
        <div className="rail-theme">
          <span>Appearance</span>
          <ThemeSwitch />
        </div>
      </div>
      <nav
        style={
          { "--item": current, "--count": items.length } as React.CSSProperties
        }
        aria-label={sample ? "Sample navigation" : "Main navigation"}
      >
        {items.map(({ id, href, label, short, Icon }, index) => {
          const props = {
            "aria-label": label,
            "aria-current": index === current ? ("page" as const) : undefined,
            title: label,
          };
          const content = (
            <>
              <Icon />
              <span className="nav-full">{label}</span>
              <span className="nav-short">{short}</span>
            </>
          );
          return sample ? (
            <a
              key={id}
              {...props}
              href="#main"
              onClick={(e) => {
                e.preventDefault();
                sample.go(id);
              }}
            >
              {content}
            </a>
          ) : (
            <Link key={id} {...props} href={preview ? "/preview" : href}>
              {content}
            </Link>
          );
        })}
      </nav>
      {!preview && (
        <dialog
          ref={dialog}
          aria-label="Quick menu"
          className="quick-menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) dialog.current?.close();
          }}
        >
          <div>
            <div className="jump-search">
              <Search />
              <input
                ref={input}
                type="text"
                aria-label="Find a page or action"
                placeholder="Find a page or action"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls="jump-results"
                aria-activedescendant={
                  commands.length ? "jump-" + selected : undefined
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelected(0);
                  list.current?.scrollTo(0, 0);
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || !commands.length) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    execute(selected);
                  }
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const next =
                      (selected +
                        (e.key === "ArrowDown" ? 1 : -1) +
                        commands.length) %
                      commands.length;
                    setSelected(next);
                    list.current?.children[next]?.scrollIntoView({
                      block: "nearest",
                    });
                  }
                }}
              />
              <button
                className="icon-button"
                aria-label="Close menu"
                type="button"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <div
              id="jump-results"
              aria-label="Pages and actions"
              role="listbox"
              ref={list}
            >
              {commands.map(({ label, Icon }, i) => (
                <button
                  key={label}
                  type="button"
                  tabIndex={-1}
                  role="option"
                  aria-selected={selected === i}
                  id={"jump-" + i}
                  onPointerMove={() => setSelected(i)}
                  onClick={() => execute(i)}
                >
                  <Icon />
                  {label}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
            {!commands.length && (
              <p role="status">No matching pages or actions</p>
            )}
            <footer>
              <kbd>↑</kbd>
              <kbd>↓</kbd> Select <kbd>Enter</kbd> Open <kbd>Esc</kbd> Close
            </footer>
          </div>
        </dialog>
      )}
    </>
  );
}
