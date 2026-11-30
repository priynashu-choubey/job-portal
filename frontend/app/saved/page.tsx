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
      <div className="border-b border-[#DDE1E5] pb-5 space-y-1">
        <h1 className="font-heading text-[27px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]">
          Saved Recruitment Records
        </h1>
        <p className="text-[14px] sm:text-[15px] text-[#596575]">
          Bookmarked notifications stored locally in your browser. No account or sign-in required.
        </p>
      </div>
      <SavedJobsView allVacancies={getAllVacancies()} />
    </section>
  );
}
