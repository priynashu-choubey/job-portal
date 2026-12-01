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
      <div className="border-b border-[var(--border)] pb-5 space-y-1">
        <h1 className="font-heading text-[30px] sm:text-[34px] font-semibold tracking-[-0.02em] text-[var(--text)]">
          Organization Directory
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)] tabular-nums">
          {sources.length} Central, PSU, research, and Madhya Pradesh organizations monitored for
          CS/IT recruitment.
        </p>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] divide-y divide-[var(--border)]">
        {sources.map((src) => {
          const activeCount = counts[src.organization_name] ?? 0;
          return (
            <div
              key={src.source_id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--elevated)]/55 transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <h2 className="font-heading text-[16px] font-semibold text-[var(--text)] break-words">
                  {src.organization_name}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {src.organization_category} · {src.state}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[13px] shrink-0">
                <span className="font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                  <strong className={activeCount > 0 ? "text-[var(--success)]" : "text-[var(--text-muted)]"}>
                    {activeCount}
                  </strong>{" "}
                  active
                </span>
                <a
                  href={src.recruitment_page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-[var(--border)] hover:bg-[var(--elevated)] text-[var(--text)] rounded-[6px] font-medium"
                >
                  Portal ↗
                </a>
                <Link
                  href={`/jobs?q=${encodeURIComponent(src.organization_name.split(" (")[0])}`}
                  className="text-[var(--accent-link)] hover:underline font-medium"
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
