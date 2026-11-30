import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Madhya Pradesh Government CS & IT Jobs",
  description:
    "MPSEDC, MAP_IT, MPOnline, Madhya Pradesh universities, Smart Cities, and district IT recruitment notifications.",
  path: "/madhya-pradesh/",
});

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
