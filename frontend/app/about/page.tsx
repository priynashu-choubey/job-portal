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
    <article className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-6 sm:p-8 max-w-3xl space-y-5">
      <div className="border-b border-[var(--border)] pb-4 space-y-1">
        <h1 className="font-heading text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[var(--text)]">
          Methodology &amp; Verification Standards
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)]">
          How GovIT Jobs India collects, classifies, and verifies government CS/IT vacancies.
        </p>
      </div>

      <p className="text-[15px] text-[var(--text-secondary)] leading-[1.65]">
        GovIT Jobs India is a free, open-source directory built to index Computer Science and
        Information Technology recruitment notifications across Indian Central Government bodies,
        PSUs, IITs/NITs/IIITs, state IT departments, and Madhya Pradesh portals.
      </p>

      <ul className="list-disc ps-5 text-[15px] text-[var(--text-secondary)] space-y-2.5 leading-[1.6]">
        <li>Every vacancy preserves its original official notification PDF or portal URL.</li>
        <li>Permanent, contractual, outsourced, and project-based roles are classified separately.</li>
        <li>Missing salary, age, or deadline fields remain unfabricated and refer back to the PDF.</li>
        <li>Official notifications always take precedence over automated summaries.</li>
      </ul>

      <p className="text-[14px] text-[var(--text-secondary)] pt-2 border-t border-[var(--border)]">
        Inspect live crawler status anytime on{" "}
        <Link href="/sources" className="text-[var(--accent-link)] hover:underline font-medium">
          Monitored Official Sources →
        </Link>
      </p>
    </article>
  );
}
