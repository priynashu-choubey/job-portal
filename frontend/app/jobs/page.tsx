import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getAllVacancies } from "@/lib/data";

export default function AllJobsPage() {
  return (
    <VacancyExplorer
      vacancies={getAllVacancies()}
      title="All CS & IT Recruitment Records"
      subtitle="Search and filter verified government, PSU, and contractual technical openings across India."
      enableStatusFilter
      defaultStatus="active"
    />
  );
}
