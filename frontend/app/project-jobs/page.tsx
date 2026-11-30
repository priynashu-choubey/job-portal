import { VacancyExplorer } from "@/components/VacancyExplorer";
import { getActiveVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Project-Based CS & IT Jobs (IIT, NIT, C-DAC)",
  description:
    "Project-funded Computer Science, AI/ML, and research IT positions in IITs, NITs, C-DAC, and government R&D centers.",
  path: "/project-jobs/",
});

export default function ProjectJobsPage() {
  const list = getActiveVacancies().filter((v) => v.employment_type === "Project-Based Job");
  return (
    <VacancyExplorer
      vacancies={list}
      title="Project-Based IT Jobs"
      subtitle="Project-funded positions in IITs, NITs, C-DAC, Smart City SPVs, and research labs."
      initialEmployment="Project-Based Job"
    />
  );
}
