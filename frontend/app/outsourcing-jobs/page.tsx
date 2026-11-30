import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";

export default function OutsourcingJobsPage() {
  const list = getActiveVacancies().filter((v) => v.employment_type === "Outsourced Job");
  return (
    <VacancyExplorer
      vacancies={list}
      title="Outsourced IT Jobs"
      subtitle="Manpower and staffing-agency roles deployed to government departments."
      initialEmployment="Outsourced Job"
    />
  );
}
