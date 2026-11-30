import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Methodology & Verification Standards",
  description:
    "How GovIT Jobs India collects, classifies, and verifies government CS/IT vacancies using official source PDFs.",
  path: "/about/",
});

export default function AboutPage() {
  return (
    <article className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-6 sm:p-8 max-w-3xl space-y-6">
      <div className="border-b border-[#DDE1E5] pb-5 space-y-1.5">
        <p className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
          Directory Standards
        </p>
        <h1 className="font-heading text-[27px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]">
          Methodology &amp; Verification Standards
        </h1>
        <p className="text-[15px] text-[#596575]">
          How GovIT Jobs India indexes, classifies, and verifies government CS/IT recruitment.
        </p>
      </div>

      <section className="space-y-3 text-[15px] text-[#17212B] leading-[1.6]">
        <p>
          GovIT Jobs India is an independent, open technical recruitment directory built to index
          Computer Science and Information Technology notices across Indian Central Government
          ministries, PSUs, IITs/NITs/IIITs, state IT departments, and Madhya Pradesh portals.
        </p>

        <h2 className="font-heading text-[19px] font-semibold text-[#17212B] pt-2">
          Verification Principles
        </h2>
        <ul className="list-disc ps-5 space-y-2 text-[14px] text-[#17212B]">
          <li>
            <strong>Authentic source precedence:</strong> Every listing preserves its original
            official recruitment PDF or government portal URL. Official documents always supersede
            automated summaries.
          </li>
          <li>
            <strong>Transparent missing fields:</strong> Unextracted salary ranges, vacancy counts,
            experience details, or deadlines remain clearly marked as unspecified rather than
            estimated or fabricated.
          </li>
          <li>
            <strong>Explicit employment classification:</strong> Permanent cadre, regular PSU,
            contractual, outsourced staffing-agency, and project-based roles are categorized
            separately.
          </li>
          <li>
            <strong>Source crawl accountability:</strong> Monitored portals remain publicly listed
            on the{" "}
            <Link href="/sources" className="text-[#174A7E] hover:underline font-medium">
              Sources page
            </Link>
            , including restricted or failed crawls.
          </li>
        </ul>

        <h2 className="font-heading text-[19px] font-semibold text-[#17212B] pt-2">
          Privacy &amp; Data Handling
        </h2>
        <p className="text-[14px] text-[#596575]">
          GovIT Jobs India does not require accounts, collect personal resumes, or use tracking
          cookies. Saved vacancies are persisted strictly within your local browser storage.
        </p>
      </section>
    </article>
  );
}
