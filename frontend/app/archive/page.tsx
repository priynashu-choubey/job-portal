import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getArchivedVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Closed & Expired Recruitment Archive",
  description:
    "Historical Indian government CS/IT recruitment notifications whose application deadlines have passed.",
  path: "/archive/",
});

export default function ArchivePage() {
  return (
    <VacancyExplorer
      vacancies={getArchivedVacancies()}
      title="Expired & Cancelled Vacancies Archive"
      subtitle="Historical recruitment notifications whose application deadlines have passed or been cancelled."
    />
  );
}
