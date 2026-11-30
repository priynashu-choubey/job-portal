import Link from "next/link";
import { formatTimestampIN } from "@/lib/format";

interface SiteFooterProps {
  lastUpdatedAt: string | null;
  sourcesCount: number;
  activeCount: number;
}

export function SiteFooter({ lastUpdatedAt, sourcesCount, activeCount }: SiteFooterProps) {
  return (
    <footer className="bg-[#FFFFFF] border-t border-[#DDE1E5] mt-16 text-[13px] text-[#596575]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-6 space-y-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-heading text-[16px] font-semibold text-[#17212B]">
              GovIT Jobs India
            </span>
            <span className="text-[12px] text-[#596575]">
              Independent Public-Sector Technical Recruitment Directory
            </span>
          </div>

          <p className="leading-relaxed">
            <strong className="font-semibold text-[#17212B]">Disclaimer &amp; Source Verification:</strong>{" "}
            This directory is an independent, non-affiliated technical index aggregating public
            recruitment notifications from {sourcesCount} official portals. Official PDFs and
            recruiting authority websites always take precedence over automated summaries. Always
            verify eligibility, fees, and dates directly at the linked official source before
            applying.
          </p>

          <p className="text-[12px] leading-relaxed">
            <strong className="font-semibold text-[#17212B]">Privacy:</strong>{" "}
            Bookmarked jobs are stored locally in your browser&apos;s storage. No account registration,
            tracking cookies, or personal data collection is used.
          </p>

          <p className="font-heading text-[12px] text-[#596575] tabular-nums pt-1">
            Active indexed opportunities: <strong className="text-[#17212B]">{activeCount}</strong>
            {" · "}
            Last verified check:{" "}
            <strong className="text-[#17212B]">
              {lastUpdatedAt ? formatTimestampIN(lastUpdatedAt) : "Not yet run"}
            </strong>
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5">
          <h2 className="font-heading text-[11px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
            Recruitment Categories
          </h2>
          <ul className="space-y-1.5 font-heading text-[13px]">
            <li>
              <Link href="/jobs" className="text-[#174A7E] hover:underline">
                All Active CS/IT Jobs
              </Link>
            </li>
            <li>
              <Link href="/permanent-jobs" className="text-[#174A7E] hover:underline">
                Permanent &amp; PSU Cadre
              </Link>
            </li>
            <li>
              <Link href="/contractual-jobs" className="text-[#174A7E] hover:underline">
                Contractual Positions
              </Link>
            </li>
            <li>
              <Link href="/outsourcing-jobs" className="text-[#174A7E] hover:underline">
                Outsourced &amp; Agency Roles
              </Link>
            </li>
            <li>
              <Link href="/madhya-pradesh" className="text-[#174A7E] hover:underline">
                Madhya Pradesh Portals
              </Link>
            </li>
            <li>
              <Link href="/closing-soon" className="text-[#174A7E] hover:underline">
                Closing Soon
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-2.5">
          <h2 className="font-heading text-[11px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
            Directory &amp; Standards
          </h2>
          <ul className="space-y-1.5 font-heading text-[13px]">
            <li>
              <Link href="/notices" className="text-[#174A7E] hover:underline">
                Official Notices &amp; Corrigenda
              </Link>
            </li>
            <li>
              <Link href="/organizations" className="text-[#174A7E] hover:underline">
                Organization Directory
              </Link>
            </li>
            <li>
              <Link href="/sources" className="text-[#174A7E] hover:underline">
                Monitored Data Sources
              </Link>
            </li>
            <li>
              <Link href="/qualifications" className="text-[#174A7E] hover:underline">
                Browse by Qualification
              </Link>
            </li>
            <li>
              <Link href="/archive" className="text-[#174A7E] hover:underline">
                Expired &amp; Closed Archive
              </Link>
            </li>
            <li>
              <Link href="/about" className="text-[#174A7E] hover:underline">
                About &amp; Verification Methodology
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
