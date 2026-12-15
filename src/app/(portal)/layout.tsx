import { requireContext } from "@/lib/auth";
import { Shell } from "@/components/shell";
export const dynamic = "force-dynamic";
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await requireContext();
  return <Shell context={context}>{children}</Shell>;
}
