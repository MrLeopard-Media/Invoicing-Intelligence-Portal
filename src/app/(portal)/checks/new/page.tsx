import Link from "next/link";
import { directory, services } from "@/lib/queries";
import { CheckForm } from "@/components/check-form";
export default async function Create({
  searchParams,
}: {
  searchParams: Promise<{ seller?: string; buyer?: string }>;
}) {
  const [p, entities] = await Promise.all([searchParams, directory()]);
  const own = entities.filter((e) => e.assigned),
    seller = own.find((e) => e.id === p.seller) ?? own[0];
  const items = seller
    ? (await services(seller.id)).filter((s) => s.state !== "retired")
    : [];
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">INVOICE PRE-FLIGHT</p>
          <h1>New invoice check</h1>
          <p>
            Check a proposed transaction against the service network before
            review.
          </p>
        </div>
        <Link className="button secondary" href="/checks">
          Check history
        </Link>
      </div>
      {!seller || entities.length < 2 ? (
        <div className="panel empty-state">
          You need an assigned seller and another active company.
        </div>
      ) : (
        <CheckForm
          key={seller.id}
          seller={seller.id}
          buyer={p.buyer}
          entities={entities}
          items={items.map(
            ({ id, title, category, buyer, stale, state, version, sales }) => ({
              id,
              title,
              category,
              buyer,
              stale,
              state,
              version,
              sales,
            }),
          )}
        />
      )}
    </>
  );
}
