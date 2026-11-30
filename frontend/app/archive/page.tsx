import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getArchivedVacancies } from "@/lib/data";

export default function ArchivePage() {
  return (
    <VacancyExplorer
      vacancies={getArchivedVacancies()}
      title="Expired & Cancelled Vacancies Archive"
      subtitle="Historical recruitment notifications whose application deadlines have passed or been cancelled."
    />
  );
}
