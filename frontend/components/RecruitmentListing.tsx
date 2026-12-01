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

export function RecruitmentListing({ vacancy }: RecruitmentListingProps) {
  const closingSoon = isClosingSoonClient(vacancy, 7);
  const statusLabel = formatVerificationLabel(vacancy);
  const locationLabel = vacancy.job_location || vacancy.state || "All India";
  const hasSalary = Boolean(vacancy.salary_min || vacancy.salary_description);
  const hasDeadline = Boolean(vacancy.application_end_date);
  const qualificationLabel =
    vacancy.qualification.length > 0 ? vacancy.qualification.join(", ") : null;

  const isClosed = statusLabel === "Closed" || statusLabel === "Cancelled";
  const statusColor = isClosed
    ? "text-[var(--error)]"
    : closingSoon
    ? "text-[var(--warning)]"
    : "text-[var(--success)]";

  return (
    <article className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 sm:p-6 hover:bg-[var(--elevated)]/55 transition-colors space-y-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className={`inline-flex items-center gap-1.5 font-medium ${statusColor}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {closingSoon ? "Closing Soon" : isClosed ? statusLabel : "Active"}
          </span>
          <span className="font-mono text-[12px] text-[var(--text-muted)]">
            IT: {vacancy.it_relevance}
          </span>
        </div>

        <h3 className="font-heading text-[19px] sm:text-[21px] font-semibold leading-[1.3] text-[var(--text)]">
          <Link
            href={`/job/${vacancy.vacancy_id}`}
            className="hover:underline underline-offset-4 break-words"
          >
            {formatPostTitle(vacancy.post_name)}
          </Link>
        </h3>

        <p className="text-[14px] sm:text-[15px] text-[var(--text-secondary)] font-medium">
          {vacancy.organization}
        </p>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 pt-3 border-t border-[var(--border)] text-[13px] sm:text-[14px]">
        <div>
          <dt className="text-[12px] text-[var(--text-muted)]">Category</dt>
          <dd className="text-[var(--text)] font-medium mt-0.5">{vacancy.employment_type}</dd>
        </div>

        <div>
          <dt className="text-[12px] text-[var(--text-muted)]">Location</dt>
          <dd className="text-[var(--text)] mt-0.5">{locationLabel}</dd>
        </div>

        {qualificationLabel && (
          <div className="sm:col-span-2 lg:col-span-1">
            <dt className="text-[12px] text-[var(--text-muted)]">Qualification</dt>
            <dd className="text-[var(--text)] mt-0.5 break-words">{qualificationLabel}</dd>
          </div>
        )}

        {hasSalary && (
          <div className="tabular-nums">
            <dt className="text-[12px] text-[var(--text-muted)]">Salary</dt>
            <dd className="text-[var(--text)] font-medium mt-0.5">{formatSalary(vacancy)}</dd>
          </div>
        )}

        {hasDeadline && (
          <div className="tabular-nums">
            <dt className="text-[12px] text-[var(--text-muted)]">Application Deadline</dt>
            <dd
              className={`font-medium mt-0.5 ${
                closingSoon ? "text-[var(--warning)]" : "text-[var(--text)]"
              }`}
            >
              {formatDateIN(vacancy.application_end_date)}
            </dd>
          </div>
        )}
      </dl>

      <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/job/${vacancy.vacancy_id}`}
            className="px-4 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-semibold rounded-[8px] transition-colors"
          >
            View Details
          </Link>
          <a
            href={vacancy.official_notification_url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 border border-[var(--border)] bg-transparent hover:bg-[var(--elevated)] text-[var(--text)] text-[14px] font-medium rounded-[8px] transition-colors"
          >
            Official Notification ↗
          </a>
        </div>

        <SaveJobButton vacancyId={vacancy.vacancy_id} compact />
      </div>
    </article>
  );
}
