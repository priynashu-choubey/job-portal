import type { Metadata } from "next";
import { formatDateIN, formatPostTitle } from "./format";
import type { Vacancy } from "./types";

const DEFAULT_SITE_URL = "https://govit-jobs.pages.dev";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, "");
}

export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}): Metadata {
  const canonicalPath = path === "/" ? "/" : path.endsWith("/") ? path : `${path}/`;
  const url = `${getSiteUrl()}${canonicalPath === "/" ? "/" : canonicalPath}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    robots: noIndex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: `${title} | GovIT Jobs India`,
      description,
      url,
      siteName: "GovIT Jobs India",
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary",
      title: `${title} | GovIT Jobs India`,
      description,
    },
  };
}

function mapEmploymentType(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("permanent") || lower.includes("regular")) return "FULL_TIME";
  if (lower.includes("contract")) return "CONTRACTOR";
  if (lower.includes("outsourc") || lower.includes("project")) return "TEMPORARY";
  if (lower.includes("intern") || lower.includes("apprentice")) return "INTERN";
  return "OTHER";
}

export function buildJobPostingJsonLd(vacancy: Vacancy): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const title = formatPostTitle(vacancy.post_name);
  const jobUrl = `${siteUrl}/job/${vacancy.vacancy_id}/`;

  const descriptionParts = [
    `${title} recruitment at ${vacancy.organization} (${vacancy.employment_type}).`,
    vacancy.qualification.length > 0
      ? `Qualification: ${vacancy.qualification.join(", ")}.`
      : null,
    vacancy.application_end_date
      ? `Last date to apply: ${formatDateIN(vacancy.application_end_date)}.`
      : null,
    vacancy.job_description || null,
  ].filter(Boolean);

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description: descriptionParts.join(" "),
    employmentType: mapEmploymentType(vacancy.employment_type),
    hiringOrganization: {
      "@type": "Organization",
      name: vacancy.organization,
      sameAs: vacancy.source_url,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: vacancy.job_location || undefined,
        addressRegion: vacancy.state || "India",
        addressCountry: "IN",
      },
    },
    identifier: {
      "@type": "PropertyValue",
      name: vacancy.organization,
      value: vacancy.vacancy_id,
    },
    url: jobUrl,
  };

  const datePosted = vacancy.notification_date || vacancy.first_discovered_at?.slice(0, 10);
  if (datePosted) schema.datePosted = datePosted;
  if (vacancy.application_end_date) schema.validThrough = vacancy.application_end_date;

  if (vacancy.salary_min) {
    schema.baseSalary = {
      "@type": "MonetaryAmount",
      currency: "INR",
      value: {
        "@type": "QuantitativeValue",
        minValue: vacancy.salary_min,
        maxValue: vacancy.salary_max ?? vacancy.salary_min,
        unitText: "MONTH",
      },
    };
  }

  return schema;
}
