import Link from "next/link";
import { Plus } from "lucide-react";
import { ReviewDesk } from "@/components/review-desk";
import { requireContext } from "@/lib/auth";
import { directory, checks } from "@/lib/queries";

export default async function Dashboard() {
  const [ctx, entities, records] = await Promise.all([
    requireContext(),
    directory(),
    checks(),
  ]);
  const own = entities.filter((e) => e.assigned);
  const admin = ctx.member.role === "admin";
  const canCheck = own.length > 0 && entities.length > 1;
  return (
    <ReviewDesk
      companies={own}
      records={records}
      admin={admin}
      canCheck={canCheck}
      newButton={
        canCheck ? (
          <Link className="button primary" href="/checks/new">
            <Plus />
            New invoice check
          </Link>
        ) : admin ? (
          <Link className="button primary" href="/companies/new">
            <Plus />
            Add company
          </Link>
        ) : null
      }
    />
  );
}
