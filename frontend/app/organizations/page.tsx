import Link from "next/link";
import { getActiveVacancies, getSources } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Government & PSU Organization Directory",
  description:
    "Central government bodies, PSUs, research centers, and Madhya Pradesh portals monitored for CS/IT recruitment.",
  path: "/organizations/",
});

export default function OrganizationsPage() {
  const sources = getSources();
  const active = getActiveVacancies();

  const counts = active.reduce<Record<string, number>>((acc, v) => {
    acc[v.organization] = (acc[v.organization] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <section className="space-y-6">
      <div className="border-b border-[#DDE1E5] pb-5 space-y-1">
        <h1 className="font-heading text-[27px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]">
          Organization Directory
        </h1>
        <p className="text-[14px] sm:text-[15px] text-[#596575] tabular-nums">
          {sources.length} Central, PSU, research, and Madhya Pradesh organizations monitored for
          CS/IT recruitment.
        </p>
      </div>

      <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm divide-y divide-[#DDE1E5]">
        {sources.map((src) => {
          const activeCount = counts[src.organization_name] ?? 0;
          return (
            <div
              key={src.source_id}
              className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F7F5]/75 transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <h2 className="font-heading text-[15px] font-semibold text-[#17212B] break-words">
                  {src.organization_name}
                </h2>
                <p className="text-[13px] text-[#596575]">
                  {src.organization_category} · {src.state}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[12px] font-heading shrink-0">
                <span className="text-[#596575] tabular-nums">
                  <strong className={activeCount > 0 ? "text-[#23734D]" : "text-[#17212B]"}>
                    {activeCount}
                  </strong>{" "}
                  active
                </span>
                <a
                  href={src.recruitment_page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 border border-[#DDE1E5] bg-[#FFFFFF] text-[#174A7E] hover:border-[#174A7E] rounded-sm font-medium"
                >
                  Official Portal ↗
                </a>
                <Link
                  href={`/jobs?q=${encodeURIComponent(src.organization_name.split(" (")[0])}`}
                  className="text-[#174A7E] hover:underline font-medium"
                >
                  Filter Jobs →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
