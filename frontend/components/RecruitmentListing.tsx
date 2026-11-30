import Link from "next/link";
import {
  formatDateIN,
  formatPostTitle,
  formatSalary,
  formatVerificationLabel,
  isClosingSoonClient,
} from "@/lib/format";
import type { Vacancy } from "@/lib/types";
import { SaveJobButton } from "./SaveJobButton";

interface RecruitmentListingProps {
  vacancy: Vacancy;
  variant?: "row" | "card";
}

export function RecruitmentListing({ vacancy, variant = "row" }: RecruitmentListingProps) {
  const closingSoon = isClosingSoonClient(vacancy, 7);
  const statusLabel = formatVerificationLabel(vacancy);
  const locationLabel = vacancy.job_location || vacancy.state || "All India";
  const qualificationLabel =
    vacancy.qualification.length > 0 ? vacancy.qualification.join(", ") : "See official notice";

  const containerClass =
    variant === "card"
      ? "bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-5 flex flex-col justify-between gap-4 hover:border-[#174A7E] transition-colors"
      : "px-4 sm:px-6 py-5 hover:bg-[#F7F7F5]/75 transition-colors flex flex-col md:flex-row md:items-start justify-between gap-4";

  return (
    <article className={containerClass}>
      <div className="space-y-2 min-w-0 flex-1">
        <div className="space-y-1">
          <h3 className="font-heading text-[17px] sm:text-[18px] font-semibold leading-[1.35]">
            <Link
              href={`/job/${vacancy.vacancy_id}`}
              className="text-[#174A7E] hover:text-[#10375E] hover:underline break-words"
            >
              {formatPostTitle(vacancy.post_name)}
            </Link>
          </h3>

          <p className="text-[14px] font-medium text-[#17212B]">
            {vacancy.organization}
            {vacancy.organization_category ? (
              <span className="font-normal text-[#596575]">
                {" · "}
                {vacancy.organization_category}
              </span>
            ) : null}
          </p>
        </div>

        <p className="font-heading text-[13px] text-[#596575] flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            className={
              vacancy.employment_type.includes("Permanent") ||
              vacancy.employment_type.includes("PSU")
                ? "text-[#23734D] font-medium"
                : "text-[#17212B] font-medium"
            }
          >
            {vacancy.employment_type}
          </span>
          <span aria-hidden="true">·</span>
          <span>{locationLabel}</span>
          <span aria-hidden="true">·</span>
          <span>IT Relevance: {vacancy.it_relevance}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              statusLabel === "Closed" || statusLabel === "Cancelled"
                ? "text-[#B13C3C] font-medium"
                : statusLabel === "Needs Verification"
                ? "text-[#9A681B]"
                : "text-[#596575]"
            }
          >
            {statusLabel}
          </span>
        </p>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-1.5 pt-2 text-[13px] border-t border-[#F0F2F3]">
          <div className="min-w-0">
            <dt className="inline font-heading text-[12px] text-[#596575]">Qualification: </dt>
            <dd className="inline text-[#17212B] break-words">{qualificationLabel}</dd>
          </div>

          <div className="tabular-nums min-w-0">
            <dt className="inline font-heading text-[12px] text-[#596575]">Salary: </dt>
            <dd className="inline text-[#17212B] font-medium">{formatSalary(vacancy)}</dd>
          </div>

          <div className="tabular-nums min-w-0">
            <dt className="inline font-heading text-[12px] text-[#596575]">Last Date: </dt>
            <dd
              className={`inline font-medium ${
                closingSoon ? "text-[#9A681B]" : "text-[#17212B]"
              }`}
            >
              {formatDateIN(vacancy.application_end_date)}
              {closingSoon ? " (Closing soon)" : ""}
            </dd>
          </div>
        </dl>
      </div>

      <div
        className={`flex flex-wrap items-center gap-2 shrink-0 ${
          variant === "row"
            ? "md:flex-col md:items-end md:min-w-[164px] pt-1 md:pt-0"
            : "pt-3 border-t border-[#DDE1E5] justify-between"
        }`}
      >
        <a
          href={vacancy.official_notification_url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 bg-[#174A7E] text-white text-[12px] font-heading font-semibold rounded-sm hover:bg-[#10375E] transition-colors"
        >
          Official PDF ↗
        </a>
        <div className="flex items-center gap-2">
          <Link
            href={`/job/${vacancy.vacancy_id}`}
            className="px-2.5 py-1.5 border border-[#DDE1E5] bg-[#FFFFFF] text-[#174A7E] text-[12px] font-heading font-semibold rounded-sm hover:border-[#174A7E] transition-colors"
          >
            Details →
          </Link>
          <SaveJobButton vacancyId={vacancy.vacancy_id} compact />
        </div>
      </div>
    </article>
  );
}
