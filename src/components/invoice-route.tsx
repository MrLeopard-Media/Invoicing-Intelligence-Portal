// A linked pair of ledger sheets echoes the seller and buyer markers in each row.
export function InvoiceRoute() {
  return (
    <svg
      className="invoice-route"
      viewBox="0 0 300 126"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          stroke={i < 8 ? "var(--blue)" : "var(--teal)"}
          opacity=".2"
          strokeWidth=".75"
          d={`M5 ${70 + i * 2} C80 ${-58 + i * 6} 210 ${195 - i * 5} 295 ${47 - i * 2}`}
        />
      ))}
      {["var(--blue)", "var(--teal)"].map((ink, i) => (
        <g
          key={ink}
          transform={
            i
              ? "translate(200 18) rotate(9 30 44)"
              : "translate(40 18) rotate(-9 30 44)"
          }
        >
          <rect
            y="5"
            x="-3"
            width="63"
            height="88"
            rx="5"
            fill={ink}
            opacity=".15"
          />
          <path
            d="M5 0H46L63 17V83Q63 88 58 88H5Q0 88 0 83V5Q0 0 5 0Z"
            fill="var(--panel)"
            stroke={ink}
            strokeWidth="1.6"
          />
          <path d="M46 0V14Q46 17 49 17H63" stroke={ink} />
          <path d="M11 16H26M11 71H26" stroke={ink} strokeWidth="4" />
          <path
            d="M11 33H52M11 42H40M11 51H52"
            stroke="var(--field-line)"
            strokeWidth="2.5"
          />
          {i === 1 && (
            <g stroke="var(--panel)" strokeWidth="2.5">
              <circle cx="56" cy="76" r="16" fill={ink} />
              <path d="M49 76l5 5 9-10" />
            </g>
          )}
        </g>
      ))}
      <path
        className="flow-line"
        d="M104 61C130 25 164 25 192 55"
        stroke="var(--blue)"
        strokeWidth="2"
        strokeDasharray="3 6"
      />
      <circle
        cx="104"
        cy="61"
        r="5"
        stroke="var(--blue)"
        strokeWidth="2"
        fill="var(--panel)"
      />
      <path d="M183 55L193 57L193 47" stroke="var(--blue)" strokeWidth="2.5" />
    </svg>
  );
}
