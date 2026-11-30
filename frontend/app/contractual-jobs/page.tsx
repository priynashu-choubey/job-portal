import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Contractual Government CS & IT Jobs",
  description:
    "Fixed-term and consolidated-pay government Computer Science and IT recruitment notices linked to official PDFs.",
  path: "/contractual-jobs/",
});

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
