import Link from "next/link";
import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "CS & IT Government Jobs by Qualification",
  description:
    "Browse verified government Computer Science and IT openings for B.Tech, M.Tech, MCA, BCA, and Diploma holders.",
  path: "/qualifications/",
});

const POPULAR_QUALIFICATIONS = ["B.Tech", "MCA", "BCA", "M.Tech", "Diploma", "Computer Science"];

export default function QualificationsPage() {
  const active = getActiveVacancies();

  return (
    <div className="space-y-6">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 space-y-3">
        <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Quick Qualification Index
        </h2>
        <div className="flex flex-wrap gap-2 text-[13px]">
          {POPULAR_QUALIFICATIONS.map((q) => {
            const count = active.filter((v) =>
              [...v.qualification, ...v.eligible_degrees, ...v.eligible_branches]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase())
            ).length;
            return (
              <Link
                key={q}
                href={`/jobs?qual=${encodeURIComponent(q)}`}
                className="px-3.5 py-2 bg-[var(--bg)] border border-[var(--border)] rounded-[8px] hover:border-[var(--accent)] text-[var(--text)] font-medium tabular-nums transition-colors"
              >
                {q} <span className="font-mono text-[var(--text-muted)] ms-1">{count}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <VacancyExplorer
        vacancies={active}
        title="Browse by Qualification"
        subtitle="Filter active CS/IT jobs by degree, branch, or diploma."
      />
    </div>
  );
}
