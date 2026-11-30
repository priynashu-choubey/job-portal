import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Outsourced IT & Agency Government Jobs",
  description:
    "Manpower and staffing-agency IT recruitment deployed across government departments (NICSI, BECIL, MPSEDC, etc.).",
  path: "/outsourcing-jobs/",
});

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
