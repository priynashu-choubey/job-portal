import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";

export default function PermanentJobsPage() {
  const list = getActiveVacancies().filter(
    (v) =>
      v.employment_type === "Permanent Government Job" ||
      v.employment_type === "Regular PSU Job"
  );
  return (
    <VacancyExplorer
      vacancies={list}
      title="Permanent Government & Regular PSU IT Jobs"
      subtitle="Regular pay-level and permanent cadre recruitment notifications."
    />
  );
}
