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
import { getAllVacancies, getUpdatesForVacancy, getVacancyById } from "@/lib/data";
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

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 sm:p-6 space-y-3">
      <h2 className="font-heading text-[20px] sm:text-[22px] font-semibold text-[var(--text)]">
        {title}
      </h2>
      {children}
    </section>
  );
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
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-10 text-center space-y-3 max-w-2xl mx-auto">
        <h1 className="font-heading text-[24px] font-semibold text-[var(--text)]">
          Vacancy Not Found
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)]">
          This recruitment record does not exist or is no longer published.
        </p>
        <Link
          href="/jobs"
          className="inline-block px-4 py-2.5 bg-[var(--accent)] text-[var(--accent-fg)] rounded-[8px] text-[14px] font-semibold"
        >
          ← Back to All Jobs
        </Link>
      </div>
    );
  }

  const displayTitle = formatPostTitle(vacancy.post_name);
  const closingSoon = isClosingSoonClient(vacancy, 7);
  const updates = getUpdatesForVacancy(vacancy);
  const statusLabel = formatVerificationLabel(vacancy);
  const isClosed = statusLabel === "Closed" || statusLabel === "Cancelled";
  const hasSalary = Boolean(vacancy.salary_min || vacancy.salary_description);
  const locationCombined = [vacancy.job_location, vacancy.district, vacancy.state]
    .filter((x, idx, arr) => Boolean(x) && arr.indexOf(x) === idx)
    .join(", ");

  const jsonLd = JSON.stringify(buildJobPostingJsonLd(vacancy)).replace(/</g, "\\u003c");

  return (
    <div className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5 text-[13px]">
        <nav aria-label="Breadcrumb" className="text-[var(--text-secondary)] flex items-center gap-2 min-w-0 flex-1">
          <Link href="/" className="hover:text-[var(--text)] hover:underline shrink-0">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/jobs" className="hover:text-[var(--text)] hover:underline shrink-0">
            All Jobs
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--text)] truncate min-w-0">{displayTitle}</span>
        </nav>

        <Link href="/jobs" className="text-[var(--accent-link)] hover:underline font-medium shrink-0">
          ← Back to Results
        </Link>
      </div>

      {/* Title Header */}
      <header className="space-y-2.5 max-w-4xl">
        <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              isClosed
                ? "text-[var(--error)]"
                : closingSoon
                ? "text-[var(--warning)]"
                : "text-[var(--success)]"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {closingSoon ? "Closing Soon" : isClosed ? statusLabel : "Active"}
          </span>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="text-[var(--text-secondary)]">{vacancy.employment_type}</span>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="font-mono text-[12px] text-[var(--text-muted)] break-all">
            ID: {vacancy.vacancy_id}
          </span>
        </div>

        <h1 className="font-heading text-[26px] sm:text-[34px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--text)] break-words">
          {displayTitle}
        </h1>

        <p className="text-[15px] sm:text-[16px] text-[var(--text-secondary)] font-medium break-words">
          {vacancy.organization}
          {vacancy.organization_category ? ` · ${vacancy.organization_category}` : ""}
        </p>
      </header>

      {/* 2-Column Reading & Action Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_330px] gap-8 items-start">
        <div className="space-y-5 min-w-0 order-2 lg:order-1">
          {updates.length > 0 && (
            <div className="bg-[var(--accent-soft)] border border-[var(--accent)] rounded-[12px] p-4 sm:p-5 space-y-2">
              <p className="font-heading text-[14px] font-semibold text-[var(--text)]">
                Official Corrigenda &amp; Updates
              </p>
              <ul className="space-y-1.5 text-[13px] text-[var(--text-secondary)]">
                {updates.map((u) => (
                  <li key={u.update_id}>
                    <a
                      href={u.official_notification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--accent-link)] hover:underline font-medium break-words"
                    >
                      {u.title} ↗
                    </a>
                    {u.extended_end_date && (
                      <span className="font-mono text-[12px] ms-2 text-[var(--warning)]">
                        Extended to {formatDateIN(u.extended_end_date)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <DetailSection title="1. Recruitment Overview">
            {vacancy.job_description && (
              <p className="text-[15px] text-[var(--text-secondary)] leading-[1.65]">
                {vacancy.job_description}
              </p>
            )}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
              <div>
                <dt className="text-[12px] text-[var(--text-muted)]">Recruiting Organization</dt>
                <dd className="text-[var(--text)] font-medium mt-0.5">{vacancy.organization}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--text-muted)]">Employment Category</dt>
                <dd className="text-[var(--text)] font-medium mt-0.5">{vacancy.employment_type}</dd>
              </div>
              {(vacancy.staffing_agency || vacancy.recruiting_agency) && (
                <div>
                  <dt className="text-[12px] text-[var(--text-muted)]">Staffing / Recruiting Agency</dt>
                  <dd className="text-[var(--text)] mt-0.5">
                    {vacancy.staffing_agency || vacancy.recruiting_agency}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[12px] text-[var(--text-muted)]">Verification Status</dt>
                <dd className="text-[var(--text)] mt-0.5">{vacancy.verification_status}</dd>
              </div>
            </dl>
          </DetailSection>

          <DetailSection title="2. Important Dates">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px] border-collapse">
                <tbody className="divide-y divide-[var(--border)] tabular-nums">
                  {vacancy.notification_date && (
                    <tr>
                      <th scope="row" className="py-2.5 pe-4 font-medium text-[var(--text-secondary)] w-36 sm:w-48">
                        Notification Date
                      </th>
                      <td className="py-2.5 font-mono text-[13px] text-[var(--text)]">
                        {formatDateIN(vacancy.notification_date)}
                      </td>
                    </tr>
                  )}
                  {vacancy.application_start_date && (
                    <tr>
                      <th scope="row" className="py-2.5 pe-4 font-medium text-[var(--text-secondary)] w-36 sm:w-48">
                        Application Start
                      </th>
                      <td className="py-2.5 font-mono text-[13px] text-[var(--text)]">
                        {formatDateIN(vacancy.application_start_date)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <th scope="row" className="py-2.5 pe-4 font-medium text-[var(--text-secondary)] w-36 sm:w-48">
                      Application Deadline
                    </th>
                    <td
                      className={`py-2.5 font-mono text-[13px] font-medium ${
                        closingSoon ? "text-[var(--warning)]" : "text-[var(--text)]"
                      }`}
                    >
                      {vacancy.application_end_date
                        ? formatDateIN(vacancy.application_end_date)
                        : "Verify inside official PDF"}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-2.5 pe-4 font-medium text-[var(--text-secondary)] w-36 sm:w-48">
                      Last Verified
                    </th>
                    <td className="py-2.5 font-mono text-[13px] text-[var(--text-muted)]">
                      {formatTimestampIN(vacancy.last_updated_at)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </DetailSection>

          <DetailSection title="3. Vacancy Details">
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[14px]">
              <div>
                <dt className="text-[12px] text-[var(--text-muted)]">Total Posts</dt>
                <dd className="font-mono text-[14px] text-[var(--text)] mt-0.5 tabular-nums">
                  {vacancy.vacancies_count ?? "As notified in PDF"}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--text-muted)]">Job Location</dt>
                <dd className="text-[var(--text)] mt-0.5">{locationCombined || "All India"}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--text-muted)]">CS/IT Classification</dt>
                <dd className="font-mono text-[13px] text-[var(--text)] mt-0.5">
                  {vacancy.it_relevance}
                </dd>
              </div>
            </dl>
          </DetailSection>

          <DetailSection title="4. Eligibility Criteria">
            <p className="text-[15px] text-[var(--text-secondary)] leading-[1.65]">
              {vacancy.experience_required
                ? `Experience requirement: ${vacancy.experience_required}. Confirm category relaxations and documentary requirements in the official notice.`
                : "Review complete post-specific experience, nationality, and category relaxation criteria directly inside the official recruitment PDF."}
            </p>
          </DetailSection>

          <DetailSection title="5. Educational Qualifications">
            <dl className="space-y-3 text-[14px]">
              <div>
                <dt className="text-[12px] text-[var(--text-muted)]">Extracted Qualifications</dt>
                <dd className="text-[var(--text)] font-medium mt-0.5">
                  {vacancy.qualification.length > 0
                    ? vacancy.qualification.join(", ")
                    : "See official notification PDF"}
                </dd>
              </div>
              {vacancy.eligible_degrees.length > 0 && (
                <div>
                  <dt className="text-[12px] text-[var(--text-muted)]">Eligible Degrees</dt>
                  <dd className="text-[var(--text)] mt-0.5">{vacancy.eligible_degrees.join(", ")}</dd>
                </div>
              )}
              {vacancy.eligible_branches.length > 0 && (
                <div>
                  <dt className="text-[12px] text-[var(--text-muted)]">Eligible Branches</dt>
                  <dd className="text-[var(--text)] mt-0.5">{vacancy.eligible_branches.join(", ")}</dd>
                </div>
              )}
            </dl>
          </DetailSection>

          <DetailSection title="6. Age Limit">
            <p className="text-[15px] text-[var(--text-secondary)]">
              {vacancy.age_limit
                ? `${vacancy.age_limit} (standard government age relaxations apply where applicable).`
                : "Exact upper/lower age limit and cut-off date are specified in the official notification."}
            </p>
          </DetailSection>

          <DetailSection title="7. Salary and Benefits">
            <p className="text-[15px] text-[var(--text)] font-medium tabular-nums">
              {hasSalary
                ? formatSalary(vacancy)
                : "Pay level or consolidated remuneration is specified in the official notification PDF."}
            </p>
            {vacancy.application_fee && (
              <p className="text-[14px] text-[var(--text-secondary)]">
                Application Fee: <strong className="text-[var(--text)]">{vacancy.application_fee}</strong>
              </p>
            )}
          </DetailSection>

          <DetailSection title="8. Selection Process">
            <p className="text-[15px] text-[var(--text-secondary)] leading-[1.65]">
              {vacancy.selection_process
                ? `${vacancy.selection_process} (as notified by ${vacancy.organization}).`
                : `Shortlisting, written test, skill test, or walk-in/interview schedule is governed by the official advertisement issued by ${vacancy.organization}.`}
            </p>
          </DetailSection>

          <DetailSection title="9. Application Procedure">
            <ol className="list-decimal ps-5 space-y-2 text-[15px] text-[var(--text-secondary)] leading-[1.6]">
              <li>Open and read the official notification PDF carefully to confirm eligibility.</li>
              <li>
                {vacancy.application_url
                  ? "Submit your application through the official application portal linked in the summary panel."
                  : "Follow the application mode (online portal, email, or walk-in venue) stated in the official PDF."}
              </li>
              <li>Verify any corrigenda or deadline extensions on the source recruitment portal.</li>
            </ol>
          </DetailSection>

          <DetailSection title="10. Official Notification &amp; Source Record">
            <dl className="space-y-3 text-[13px]">
              <div>
                <dt className="text-[var(--text-muted)]">Official Notification URL</dt>
                <dd className="mt-0.5 break-all">
                  <a
                    href={vacancy.official_notification_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-link)] hover:underline font-mono"
                  >
                    {vacancy.official_notification_url} ↗
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Source Recruitment Portal</dt>
                <dd className="mt-0.5 break-all">
                  <a
                    href={vacancy.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-link)] hover:underline font-mono"
                  >
                    {vacancy.source_url} ↗
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Document SHA-256</dt>
                <dd className="font-mono text-[12px] text-[var(--text-muted)] break-all mt-0.5">
                  {vacancy.document_hash}
                </dd>
              </div>
            </dl>
          </DetailSection>
        </div>

        {/* Sticky Application Summary Panel */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-20 bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 sm:p-6 space-y-5">
          <div className="space-y-1 border-b border-[var(--border)] pb-4">
            <h2 className="font-heading text-[18px] font-semibold text-[var(--text)]">
              Application Summary
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Direct official links &amp; key facts
            </p>
          </div>

          <dl className="space-y-3 text-[14px] tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--text-muted)]">Deadline</dt>
              <dd
                className={`font-mono text-[13px] font-medium text-right ${
                  closingSoon ? "text-[var(--warning)]" : "text-[var(--text)]"
                }`}
              >
                {vacancy.application_end_date
                  ? formatDateIN(vacancy.application_end_date)
                  : "See PDF"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--text-muted)]">Location</dt>
              <dd className="text-[var(--text)] text-right">{locationCombined || "All India"}</dd>
            </div>
            {hasSalary && (
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--text-muted)]">Salary</dt>
                <dd className="text-[var(--text)] font-medium text-right">{formatSalary(vacancy)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--text-muted)]">Type</dt>
              <dd className="text-[var(--text)] text-right">{vacancy.employment_type}</dd>
            </div>
          </dl>

          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            {vacancy.application_url ? (
              <>
                <a
                  href={vacancy.application_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full text-center px-4 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-semibold rounded-[8px] transition-colors"
                >
                  Apply Online ↗
                </a>
                <a
                  href={vacancy.official_notification_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full text-center px-4 py-2.5 border border-[var(--border)] hover:bg-[var(--elevated)] text-[var(--text)] text-[14px] font-medium rounded-[8px] transition-colors"
                >
                  Official Notification PDF ↗
                </a>
              </>
            ) : (
              <a
                href={vacancy.official_notification_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center px-4 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-semibold rounded-[8px] transition-colors"
              >
                Official Notification PDF ↗
              </a>
            )}

            <div className="grid grid-cols-1 gap-2 pt-1">
              <SaveJobButton vacancyId={vacancy.vacancy_id} />
              <CopyLinkButton url={vacancy.official_notification_url} />
            </div>
          </div>

          <p className="text-[12px] text-[var(--text-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
            Official Precedence: Verify all dates and rules inside the linked PDF before applying.
          </p>
        </aside>
      </div>
    </div>
  );
}
