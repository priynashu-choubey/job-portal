import Link from "next/link";
import { formatTimestampIN } from "@/lib/format";
import { BrandMark } from "./BrandMark";

interface SiteFooterProps {
  lastUpdatedAt: string | null;
  sourcesCount: number;
  activeCount: number;
}

export function SiteFooter({ lastUpdatedAt, sourcesCount, activeCount }: SiteFooterProps) {
  return (
    <footer className="bg-[var(--nav)] border-t border-[var(--border)] mt-16 text-[13px] text-[var(--text-secondary)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-6 space-y-3">
          <div className="inline-flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" />
            <p className="font-heading text-[16px] font-bold tracking-tight text-[var(--text)]">
              <span className="text-[var(--accent-link)]">GovIT</span> Jobs India
            </p>
          </div>
          <p className="leading-relaxed">
            Independent public-sector technical recruitment discovery across {sourcesCount} official
            portals. Always confirm eligibility, fees, and dates on the linked official notification
            PDF before applying.
          </p>
          <p className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums pt-1">
            {activeCount} active openings · Last checked{" "}
            {lastUpdatedAt ? formatTimestampIN(lastUpdatedAt) : "Never"}
          </p>
        </div>

        <div className="md:col-span-3 space-y-2">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Categories
          </h2>
          <ul className="space-y-1.5 text-[13px]">
            <li><Link href="/jobs" className="hover:text-[var(--text)] hover:underline">All Active Jobs</Link></li>
            <li><Link href="/permanent-jobs" className="hover:text-[var(--text)] hover:underline">Permanent &amp; PSU</Link></li>
            <li><Link href="/contractual-jobs" className="hover:text-[var(--text)] hover:underline">Contractual</Link></li>
            <li><Link href="/outsourcing-jobs" className="hover:text-[var(--text)] hover:underline">Outsourced</Link></li>
            <li><Link href="/madhya-pradesh" className="hover:text-[var(--text)] hover:underline">Madhya Pradesh</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-2">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Verification &amp; Tools
          </h2>
          <ul className="space-y-1.5 text-[13px]">
            <li><Link href="/notices" className="hover:text-[var(--text)] hover:underline">Official Notices</Link></li>
            <li><Link href="/organizations" className="hover:text-[var(--text)] hover:underline">Organizations</Link></li>
            <li><Link href="/sources" className="hover:text-[var(--text)] hover:underline">Source Health</Link></li>
            <li><Link href="/qualifications" className="hover:text-[var(--text)] hover:underline">Qualifications</Link></li>
            <li><Link href="/about" className="hover:text-[var(--text)] hover:underline">Methodology &amp; Privacy</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
