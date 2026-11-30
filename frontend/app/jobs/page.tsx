import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getAllVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "All CS & IT Government Jobs",
  description:
    "Search and filter active and archived government, PSU, contractual, and outsourced CS/IT recruitment across India.",
  path: "/jobs/",
});

export default function AllJobsPage() {
  return (
    <VacancyExplorer
      vacancies={getAllVacancies()}
      title="All CS & IT Recruitment Records"
      subtitle="Search and filter verified government, PSU, and contractual technical openings across India."
      enableStatusFilter
      defaultStatus="active"
    />
  );
}
