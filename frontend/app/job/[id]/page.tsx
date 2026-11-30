import type { Metadata } from "next";
import Link from "next/link";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { SaveJobButton } from "@/components/SaveJobButton";
import {
  formatDateIN,
  formatPostTitle,
  formatSalary,
  formatTimestampIN,
  formatVerificationLabel,
  isClosingSoonClient,
} from "@/lib/format";
import { getAllVacancies, getVacancyById } from "@/lib/data";
import { buildJobPostingJsonLd, buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const vacancy = getVacancyById(id);
  if (!vacancy) {
    return buildPageMetadata({
      title: "Recruitment Record Not Found",
      description: "Requested government CS/IT recruitment record was not found.",
      path: `/job/${id}/`,
      noIndex: true,
    });
  }
  const title = formatPostTitle(vacancy.post_name);
  const quals =
    vacancy.qualification.length > 0 ? `Qualification: ${vacancy.qualification.join(", ")}. ` : "";
  const deadline = vacancy.application_end_date
    ? `Last date: ${formatDateIN(vacancy.application_end_date)}. `
    : "";
  return buildPageMetadata({
    title: `${title} — ${vacancy.organization}`,
    description: `${title} (${vacancy.employment_type}) at ${vacancy.organization}. ${quals}${deadline}Direct official notification PDF and details.`,
    path: `/job/${vacancy.vacancy_id}/`,
  });
}

export function generateStaticParams() {
  const vacancies = getAllVacancies();
  if (vacancies.length === 0) {
    return [{ id: "none" }];
  }
  return vacancies.map((v) => ({ id: v.vacancy_id }));
}

function ValueCell({
  value,
  fallback = "Not specified in extracted notice",
}: {
  value: string | number | null | undefined;
  fallback?: string;
}) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return <span className="text-[#596575] italic">{fallback}</span>;
  }
  return <span className="text-[#17212B] font-medium">{value}</span>;
}

export default async function VacancyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vacancy = getVacancyById(id);

  if (!vacancy) {
    return (
      <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-10 text-center space-y-3 max-w-2xl mx-auto">
        <h1 className="font-heading text-[22px] font-semibold text-[#17212B]">
          Recruitment Record Not Found
        </h1>
        <p className="text-[14px] text-[#596575]">
          This recruitment record does not exist or is no longer present in the directory.
        </p>
        <Link
          href="/jobs"
          className="inline-block font-heading text-[13px] font-semibold text-[#174A7E] hover:underline"
        >
          ← Return to Recruitment Directory
        </Link>
      </div>
    );
  }

  const displayTitle = formatPostTitle(vacancy.post_name);
  const closingSoon = isClosingSoonClient(vacancy, 7);
  const statusLabel = formatVerificationLabel(vacancy);
  const needsVerification =
    vacancy.verification_status.toLowerCase().includes("verification") ||
    vacancy.employment_type.toLowerCase().includes("unclassified");

  const locationCombined = [vacancy.job_location, vacancy.district, vacancy.state]
    .filter((x, idx, arr) => Boolean(x) && arr.indexOf(x) === idx)
    .join(", ");

  const jsonLd = JSON.stringify(buildJobPostingJsonLd(vacancy)).replace(/</g, "\\u003c");

  return (
    <div className="space-y-6 max-w-5xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE1E5] pb-3 text-[12px] font-heading">
        <nav aria-label="Breadcrumb" className="text-[#596575] flex items-center gap-2 min-w-0">
          <Link href="/" className="hover:text-[#174A7E] hover:underline shrink-0">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/jobs" className="hover:text-[#174A7E] hover:underline shrink-0">
            All Jobs
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#17212B] font-medium truncate min-w-0">{displayTitle}</span>
        </nav>

        <Link
          href="/jobs"
          className="text-[#174A7E] hover:underline font-semibold shrink-0"
        >
          ← Back to Results
        </Link>
      </div>

      <article className="space-y-6">
        {/* Recruitment Overview Header */}
        <header className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-5 sm:p-7 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <p className="font-heading text-[12px] text-[#596575] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-semibold text-[#17212B]">{vacancy.employment_type}</span>
                <span aria-hidden="true">·</span>
                <span>IT Relevance: {vacancy.it_relevance}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    needsVerification
                      ? "text-[#9A681B] font-medium"
                      : statusLabel === "Closed" || statusLabel === "Cancelled"
                      ? "text-[#B13C3C] font-medium"
                      : "text-[#23734D] font-medium"
                  }
                >
                  {statusLabel}
                </span>
              </p>

              <h1 className="font-heading text-[26px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]">
                {displayTitle}
              </h1>

              <p className="text-[15px] text-[#596575]">
                <strong className="font-medium text-[#17212B]">{vacancy.organization}</strong>
                {vacancy.organization_category ? ` · ${vacancy.organization_category}` : ""}
              </p>
            </div>

            <div className="shrink-0">
              <SaveJobButton vacancyId={vacancy.vacancy_id} />
            </div>
          </div>

          <div className="border-t border-[#DDE1E5] pt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={vacancy.official_notification_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-[#174A7E] text-white rounded-sm hover:bg-[#10375E] text-[13px] font-heading font-semibold transition-colors"
              >
                Open Official Notification PDF ↗
              </a>
              {vacancy.application_url && (
                <a
                  href={vacancy.application_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#23734D] text-white rounded-sm hover:opacity-90 text-[13px] font-heading font-semibold transition-opacity"
                >
                  Apply Online ↗
                </a>
              )}
              <a
                href={vacancy.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 border border-[#DDE1E5] bg-[#FFFFFF] text-[#174A7E] rounded-sm hover:border-[#174A7E] text-[13px] font-heading font-medium transition-colors"
              >
                Source Portal ↗
              </a>
            </div>
            <CopyLinkButton url={vacancy.official_notification_url} />
          </div>

          {closingSoon && (
            <p className="border-s-2 border-[#B47B35] bg-[#F7F7F5] px-3.5 py-2 text-[13px] text-[#9A681B] font-heading">
              <strong>Approaching Deadline:</strong> Applications close on{" "}
              <span className="tabular-nums font-semibold">
                {formatDateIN(vacancy.application_end_date)}
              </span>
              . Confirm exact cut-off time in the official PDF.
            </p>
          )}
        </header>

        {/* Overview & Important Dates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm overflow-hidden">
            <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575] bg-[#F0F2F3] border-b border-[#DDE1E5] px-4 py-2.5">
              Position &amp; Vacancy Overview
            </h2>
            <dl className="divide-y divide-[#DDE1E5] text-[13px]">
              <div className="grid grid-cols-[140px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Organization</dt>
                <dd><ValueCell value={vacancy.organization} /></dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Designation</dt>
                <dd><ValueCell value={displayTitle} /></dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Department</dt>
                <dd><ValueCell value={vacancy.department} fallback="Unspecified" /></dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Recruitment Type</dt>
                <dd><ValueCell value={vacancy.employment_type} /></dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Location</dt>
                <dd><ValueCell value={locationCombined || "All India"} /></dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] px-4 py-2.5 gap-3 tabular-nums">
                <dt className="text-[#596575]">Total Vacancies</dt>
                <dd>
                  <ValueCell
                    value={vacancy.vacancies_count}
                    fallback="See official notification"
                  />
                </dd>
              </div>
            </dl>
          </section>

          <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm overflow-hidden">
            <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575] bg-[#F0F2F3] border-b border-[#DDE1E5] px-4 py-2.5">
              Important Dates &amp; Remuneration
            </h2>
            <dl className="divide-y divide-[#DDE1E5] text-[13px] tabular-nums">
              <div className="grid grid-cols-[150px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Notification Date</dt>
                <dd>
                  <ValueCell
                    value={vacancy.notification_date ? formatDateIN(vacancy.notification_date) : null}
                    fallback="Unspecified"
                  />
                </dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Application Begin</dt>
                <dd>
                  <ValueCell
                    value={
                      vacancy.application_start_date
                        ? formatDateIN(vacancy.application_start_date)
                        : null
                    }
                    fallback="Unspecified"
                  />
                </dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Last Date to Apply</dt>
                <dd className={closingSoon ? "text-[#9A681B] font-semibold" : "text-[#174A7E] font-semibold"}>
                  {vacancy.application_end_date
                    ? formatDateIN(vacancy.application_end_date)
                    : "Unspecified — verify in PDF"}
                </dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Salary / Pay</dt>
                <dd>
                  <ValueCell
                    value={
                      vacancy.salary_min || vacancy.salary_description ? formatSalary(vacancy) : null
                    }
                    fallback="Unspecified — check pay level in PDF"
                  />
                </dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Age Limit</dt>
                <dd><ValueCell value={vacancy.age_limit} fallback="See official notice" /></dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] px-4 py-2.5 gap-3">
                <dt className="text-[#596575]">Last Checked</dt>
                <dd className="text-[#596575]">{formatTimestampIN(vacancy.last_updated_at)}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Eligibility & Qualifications */}
        <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm overflow-hidden">
          <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575] bg-[#F0F2F3] border-b border-[#DDE1E5] px-4 py-2.5">
            Eligibility &amp; Educational Qualification
          </h2>
          <dl className="divide-y divide-[#DDE1E5] text-[13px]">
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-3 gap-2">
              <dt className="font-heading font-medium text-[#596575]">Educational Qualification</dt>
              <dd>
                <ValueCell
                  value={vacancy.qualification.length > 0 ? vacancy.qualification.join(", ") : null}
                  fallback="Requires verification in official notice"
                />
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-3 gap-2">
              <dt className="font-heading font-medium text-[#596575]">Eligible Degrees</dt>
              <dd>
                <ValueCell
                  value={
                    vacancy.eligible_degrees.length > 0 ? vacancy.eligible_degrees.join(", ") : null
                  }
                  fallback="Not separately listed"
                />
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-3 gap-2">
              <dt className="font-heading font-medium text-[#596575]">Eligible Branches</dt>
              <dd>
                <ValueCell
                  value={
                    vacancy.eligible_branches.length > 0 ? vacancy.eligible_branches.join(", ") : null
                  }
                  fallback="Not separately listed"
                />
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-3 gap-2">
              <dt className="font-heading font-medium text-[#596575]">Experience Requirements</dt>
              <dd>
                <ValueCell
                  value={vacancy.experience_required}
                  fallback="Unspecified — check official PDF"
                />
              </dd>
            </div>
          </dl>
        </section>

        {/* Application Procedure & Role Details */}
        <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-5 sm:p-6 space-y-4">
          <h2 className="font-heading text-[18px] font-semibold text-[#17212B] border-b border-[#DDE1E5] pb-2">
            Application Procedure &amp; Role Summary
          </h2>

          {vacancy.job_description ? (
            <p className="text-[14px] text-[#17212B] whitespace-pre-line leading-[1.6]">
              {vacancy.job_description}
            </p>
          ) : (
            <p className="text-[14px] text-[#596575] italic">
              Detailed job responsibilities and selection steps were not extracted into plain text.
              Open the linked official PDF notification for complete instructions.
            </p>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#F0F2F3] text-[13px]">
            <div>
              <dt className="font-heading text-[#596575]">Recruiting Authority / Employer</dt>
              <dd className="mt-0.5">
                <ValueCell value={vacancy.employer || vacancy.organization} />
              </dd>
            </div>
            <div>
              <dt className="font-heading text-[#596575]">Recruiting / Staffing Agency</dt>
              <dd className="mt-0.5">
                <ValueCell
                  value={vacancy.staffing_agency || vacancy.recruiting_agency || "Direct recruitment"}
                />
              </dd>
            </div>
          </dl>
        </section>

        {/* Source & Verification Information */}
        <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm overflow-hidden">
          <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575] bg-[#F0F2F3] border-b border-[#DDE1E5] px-4 py-2.5">
            Source &amp; Verification Information
          </h2>
          <dl className="divide-y divide-[#DDE1E5] text-[13px]">
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-2.5 gap-2">
              <dt className="font-heading text-[#596575]">Verification Status</dt>
              <dd className={needsVerification ? "text-[#9A681B] font-medium" : "text-[#17212B] font-medium"}>
                {vacancy.verification_status}
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-2.5 gap-2">
              <dt className="font-heading text-[#596575]">Official Notification URL</dt>
              <dd className="min-w-0">
                <a
                  href={vacancy.official_notification_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#174A7E] hover:underline break-all"
                >
                  {vacancy.official_notification_url} ↗
                </a>
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-2.5 gap-2">
              <dt className="font-heading text-[#596575]">Source Recruitment Portal</dt>
              <dd className="min-w-0">
                <a
                  href={vacancy.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#174A7E] hover:underline break-all"
                >
                  {vacancy.source_url} ↗
                </a>
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] px-4 py-2.5 gap-2 tabular-nums">
              <dt className="font-heading text-[#596575]">First Indexed / Document Hash</dt>
              <dd className="text-[#596575] break-all">
                {formatTimestampIN(vacancy.first_discovered_at)} ·{" "}
                <span className="font-mono text-[12px]">{vacancy.document_hash || "N/A"}</span>
              </dd>
            </div>
          </dl>
          <div className="bg-[#F7F7F5] border-t border-[#DDE1E5] px-4 py-3 text-[12px] text-[#596575]">
            <strong className="text-[#17212B]">Official Precedence:</strong> Fields shown in italic
            were not present in automated extraction and require verification directly inside the
            official PDF notification.
          </div>
        </section>
      </article>
    </div>
  );
}
