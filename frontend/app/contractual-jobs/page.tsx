import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";

export default function ContractualJobsPage() {
  const list = getActiveVacancies().filter((v) => v.employment_type === "Contractual Job");
  return (
    <VacancyExplorer
      vacancies={list}
      title="Contractual CS/IT Jobs"
      subtitle="Direct fixed-term and consolidated-pay government IT contracts."
      initialEmployment="Contractual Job"
    />
  );
}
