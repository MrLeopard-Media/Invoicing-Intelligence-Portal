import { ArrowRight, CircleCheck } from "lucide-react";
import { initialChecks } from "@/lib/sample";
import { money } from "@/lib/portal";

// An example from the public sample, independent of the signed-in workspace.
export function InvoiceExample() {
  const { report } = initialChecks()[0];
  const total = money(report.total, report.currency);
  return (
    <figure className="invoice-example">
      <figcaption>
        Sample invoice check{" "}
        <span>
          <CircleCheck />
          Mapped
        </span>
      </figcaption>
      <div className="invoice-pair">
        <div>
          <span>Seller</span>
          {report.seller}
        </div>
        <ArrowRight aria-hidden="true" />
        <div>
          <span>Buyer</span>
          {report.buyer}
        </div>
      </div>
      <div className="invoice-line">
        {report.lines[0].title}
        <span>{total}</span>
      </div>
      <div className="invoice-sum">
        <svg
          aria-hidden="true"
          viewBox="0 0 132 56"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.75"
        >
          {Array.from({ length: 23 }, (_, i) => (
            <ellipse
              key={i}
              cx="66"
              cy="28"
              rx="62"
              ry="15"
              transform={`rotate(${i * 1.8 - 19.8} 66 28)`}
            />
          ))}
        </svg>
        <div>
          Total<strong>{total}</strong>
        </div>
      </div>
    </figure>
  );
}
