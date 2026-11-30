import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Recently Discovered CS & IT Vacancies",
  description:
    "Newest government Computer Science and IT recruitment notifications sorted by discovery timestamp.",
  path: "/new-jobs/",
});

export default function NewJobsPage() {
  const sorted = [...getActiveVacancies()].sort((a, b) =>
    b.first_discovered_at.localeCompare(a.first_discovered_at)
  );
  return (
    <VacancyExplorer
      vacancies={sorted}
      title="Recently Discovered Vacancies"
      subtitle="Newest CS/IT recruitment notifications sorted by discovery timestamp."
    />
  );
}
