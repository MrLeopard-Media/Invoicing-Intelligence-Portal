import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./workflow.css";
export const metadata: Metadata = {
  title: {
    default: "Interlink · Invoicing Intelligence",
    template: "%s · Interlink",
  },
  description: "Your companies. One connected workspace.",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
