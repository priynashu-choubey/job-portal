import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies, isClosingSoon } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Closing Soon Government CS & IT Jobs",
  description:
    "Active government Computer Science and IT recruitment notices with application deadlines within 7 days.",
  path: "/closing-soon/",
});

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
