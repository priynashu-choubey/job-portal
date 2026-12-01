import type { Vacancy } from "./types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const ACRONYMS = new Set([
  "IT", "CS", "PSU", "NIC", "NIELIT", "CDAC", "ISRO", "DRDO", "BEL", "MPSEDC",
  "MP", "CGPSC", "APSC", "NWCS", "DM", "SE", "MCA", "BCA", "AI", "ML", "JRF",
]);

export function formatPostTitle(raw: string): string {
  if (!raw.includes("_") && !/[A-Z]{4,}-[A-Z0-9]{2,}/.test(raw)) {
    return raw;
  }
  const spaced = raw.replace(/[_]+/g, " ").replace(/([A-Za-z])-([A-Za-z0-9])/g, "$1 $2");
  return spaced
    .split(/\s+/)
    .map((word) => {
      const clean = word.replace(/[^A-Za-z0-9]/g, "");
      if (ACRONYMS.has(clean.toUpperCase())) return word.toUpperCase();
      if (/^[A-Z0-9()-]+$/.test(word) && word.length > 3) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      return word;
    })
    .join(" ");
}

export function formatSalary(v: Vacancy): string {
  if (v.salary_min && v.salary_max) {
    if (v.salary_min === v.salary_max) {
      return inrFormatter.format(v.salary_min);
    }
    return `${inrFormatter.format(v.salary_min)} – ${inrFormatter.format(v.salary_max)}`;
  }
  return v.salary_description || "Unspecified";
}

export function formatDateIN(value: string | null | undefined): string {
  if (!value) return "Unspecified";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return dateFormatter.format(parsed);
}

export function formatTimestampIN(value: string | null | undefined): string {
  if (!value) return "Never";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return dateTimeFormatter.format(parsed);
}

export function employmentDotColor(type: string): string {
  if (type.includes("Permanent") || type.includes("PSU")) return "bg-[#23734D]";
  if (type.includes("Contractual")) return "bg-[#B47B35]";
  if (type.includes("Outsourced")) return "bg-[#174A7E]";
  if (type.includes("Project")) return "bg-[#596575]";
  return "bg-[#596575]";
}

export function todayISOInIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function isArchivedClient(v: Vacancy): boolean {
  if (
    v.verification_status === "Expired" ||
    v.verification_status === "Cancelled" ||
    v.application_status === "closed" ||
    v.application_status === "cancelled"
  ) {
    return true;
  }
  if (v.application_end_date && /^\d{4}-\d{2}-\d{2}/.test(v.application_end_date)) {
    return v.application_end_date.slice(0, 10) < todayISOInIST();
  }
  return false;
}

export function isClosingSoonClient(v: Vacancy, days = 7): boolean {
  if (!v.application_end_date || isArchivedClient(v)) {
    return false;
  }
  const end = new Date(`${v.application_end_date.slice(0, 10)}T00:00:00Z`);
  const today = new Date(`${todayISOInIST()}T00:00:00Z`);
  if (Number.isNaN(end.getTime()) || Number.isNaN(today.getTime())) return false;
  const diffDays = (end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

export function formatVerificationLabel(v: Vacancy): string {
  if (v.application_status === "closed" || v.verification_status === "Expired") {
    return "Closed";
  }
  if (v.application_status === "cancelled" || v.verification_status === "Cancelled") {
    return "Cancelled";
  }
  return v.verification_status || "Listed";
}
