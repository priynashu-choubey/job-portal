import { SavedJobsView } from "@/components/SavedJobsView";
import { getAllVacancies } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Saved Recruitment Records",
  description: "Locally bookmarked government CS/IT recruitment notices.",
  path: "/saved/",
  noIndex: true,
});

export default function SavedJobsPage() {
  return (
    <section className="space-y-6">
      <div className="border-b border-[var(--border)] pb-5 space-y-1">
        <h1 className="font-heading text-[30px] sm:text-[34px] font-semibold tracking-[-0.02em] text-[var(--text)]">
          Saved Jobs
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)]">
          Bookmarked notifications stored locally in your browser. No account required.
        </p>
      </div>
      <SavedJobsView allVacancies={getAllVacancies()} />
    </section>
  );
}
