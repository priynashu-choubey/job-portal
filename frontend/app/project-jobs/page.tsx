import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";

export default function ProjectJobsPage() {
  const list = getActiveVacancies().filter((v) => v.employment_type === "Project-Based Job");
  return (
    <VacancyExplorer
      vacancies={list}
      title="Project-Based IT Jobs"
      subtitle="Project-funded positions in IITs, NITs, C-DAC, Smart City SPVs, and research labs."
      initialEmployment="Project-Based Job"
    />
  );
}
