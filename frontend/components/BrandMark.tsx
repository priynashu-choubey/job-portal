export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="6.5"
        fill="#0C0D0E"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
      />
      <path d="M21 4.5H27.5V11L21 4.5Z" fill="var(--accent)" />
      <text
        x="15.5"
        y="20"
        textAnchor="middle"
        fill="#F3F2EF"
        fontSize="12.5"
        fontWeight="800"
        letterSpacing="-0.5"
        fontFamily="var(--font-heading)"
      >
        GI
      </text>
      <rect x="6" y="24.25" width="20" height="2.75" rx="1.375" fill="var(--accent)" />
    </svg>
  );
}
