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
      <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-4 sm:p-5 space-y-3">
        <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
          Qualification Index
        </h2>
        <div className="flex flex-wrap gap-2 text-[13px] font-heading">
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
                className="px-3 py-1.5 bg-[#F7F7F5] border border-[#DDE1E5] rounded-sm hover:border-[#174A7E] hover:text-[#174A7E] text-[#17212B] tabular-nums transition-colors"
              >
                {q} ({count})
              </Link>
            );
          })}
        </div>
      </div>

      <VacancyExplorer
        vacancies={active}
        title="Browse by Qualification"
        subtitle="Filter active CS/IT vacancies by degree, branch, or diploma requirement."
      />
    </div>
  );
}
