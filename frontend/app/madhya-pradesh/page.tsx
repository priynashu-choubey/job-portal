import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";

export default function MadhyaPradeshJobsPage() {
  const list = getActiveVacancies().filter((v) => v.state === "Madhya Pradesh");
  return (
    <VacancyExplorer
      vacancies={list}
      title="Madhya Pradesh CS/IT Vacancies"
      subtitle="MPSEDC, MAP_IT, MPOnline, MP universities, Smart Cities, and district IT openings."
      initialState="Madhya Pradesh"
    />
  );
}
