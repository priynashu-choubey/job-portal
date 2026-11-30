import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies, isClosingSoon } from "@/lib/data";

export default function ClosingSoonPage() {
  const list = getActiveVacancies().filter((v) => isClosingSoon(v, 7));
  return (
    <VacancyExplorer
      vacancies={list}
      title="Closing Soon (Next 7 Days)"
      subtitle="Active CS/IT notifications with upcoming application deadlines."
    />
  );
}
