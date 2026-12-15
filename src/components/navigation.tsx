"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Network,
  ClipboardCheck,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
export function Navigation({
  admin,
  preview = false,
}: {
  admin: boolean;
  preview?: boolean;
}) {
  const pathname = usePathname();
  const items = [
    { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
    { href: "/companies", label: "Companies", Icon: Building2 },
    { href: "/services", label: "Service network", Icon: Network },
    { href: "/checks", label: "Invoice checks", Icon: ClipboardCheck },
    ...(admin ? [{ href: "/admin", label: "Admin", Icon: ShieldCheck }] : []),
  ];
  return (
    <nav aria-label="Main navigation">
      {items.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={preview ? "/preview" : href}
          aria-current={
            (preview ? href === "/companies" : pathname.startsWith(href))
              ? "page"
              : undefined
          }
        >
          <Icon size={19} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
