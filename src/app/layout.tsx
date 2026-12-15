import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./workflow.css";
import "./desk.css";
import "./navigation.css";
export const metadata: Metadata = {
  title: {
    default: "Interlink · Invoicing Intelligence",
    template: "%s · Interlink",
  },
  description:
    "Check inter-company invoices against mapped services and record review decisions.",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Resolve appearance before paint without making public pages dynamic. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var t;try{t=localStorage.getItem("interlink-theme")}catch(e){}document.documentElement.dataset.theme=t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"})()`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
