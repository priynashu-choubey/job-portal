"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { formatPostTitle, formatSalary, isClosingSoonClient } from "@/lib/format";
import { useSavedVacancies } from "@/lib/saved";
import type { NotificationRecord, SourceRecord, Vacancy } from "@/lib/types";

interface HomeDashboardProps {
  vacancies: Vacancy[];
  notifications?: NotificationRecord[];
  sources?: SourceRecord[];
  closingSoonCount?: number;
  lastUpdatedAt?: string | null;
}

type TabKey = "all" | "permanent" | "contractual" | "outsourced";
type SortKey = "newest" | "deadline" | "organization" | "title";
type DeadlineFilter = "all" | "7d" | "30d" | "unspecified";

const TABS: { key: TabKey; label: string }[] = [
  { key: "all", label: "All jobs" },
  { key: "permanent", label: "Permanent" },
  { key: "contractual", label: "Contractual" },
  { key: "outsourced", label: "Outsourced" },
];

const QUAL_CHOICES = ["B.Tech", "MCA", "BCA", "M.Tech", "Diploma"];

function isAddedRecently(isoDate: string, days = 7): boolean {
  if (!isoDate) return false;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  const diffMs = Date.now() - parsed.getTime();
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

function getLocationLabel(v: Vacancy): string {
  return (v.job_location || v.state || "").trim();
}

function getQualificationLabel(v: Vacancy): string {
  if (v.eligible_degrees.length > 0) {
    return v.eligible_degrees.join(" & ");
  }
  if (v.qualification.length > 0) {
    return v.qualification.slice(0, 2).join(" & ");
  }
  return "";
}

function getSalaryLabel(v: Vacancy): string {
  const formatted = formatSalary(v);
  if (!formatted || formatted === "Unspecified") return "";
  return formatted;
}

export function HomeDashboard({ vacancies }: HomeDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [qualFilter, setQualFilter] = useState("B.Tech");
  const [orgFilter, setOrgFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { isSaved, toggleSave } = useSavedVacancies();

  const organizations = useMemo(() => {
    return Array.from(new Set(vacancies.map((v) => v.organization).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [vacancies]);

  const locations = useMemo(() => {
    return Array.from(
      new Set(vacancies.map((v) => getLocationLabel(v)).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
  }, [vacancies]);

  const buckets = useMemo(() => {
    const permanent = vacancies.filter(
      (v) =>
        v.employment_type === "Permanent Government Job" ||
        v.employment_type === "Regular PSU Job"
    );
    const contractual = vacancies.filter((v) => v.employment_type === "Contractual Job");
    const outsourced = vacancies.filter((v) => v.employment_type === "Outsourced Job");
    return { all: vacancies, permanent, contractual, outsourced };
  }, [vacancies]);

  const filteredVacancies = useMemo(() => {
    const list = buckets[activeTab];
    const q = query.trim().toLowerCase();
    const qual = qualFilter.trim().toLowerCase();

    const matched = list.filter((v) => {
      if (q) {
        const hay = `${v.post_name} ${formatPostTitle(v.post_name)} ${v.organization} ${v.job_location} ${v.state}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (qual) {
        const ql = [...v.qualification, ...v.eligible_degrees, ...v.eligible_branches]
          .join(" ")
          .toLowerCase();
        if (!ql.includes(qual)) return false;
      }
      if (orgFilter !== "all" && v.organization !== orgFilter) {
        return false;
      }
      if (locationFilter !== "all" && getLocationLabel(v) !== locationFilter) {
        return false;
      }
      if (deadlineFilter === "7d" && !isClosingSoonClient(v, 7)) {
        return false;
      }
      if (deadlineFilter === "30d" && !isClosingSoonClient(v, 30)) {
        return false;
      }
      if (deadlineFilter === "unspecified" && Boolean(v.application_end_date)) {
        return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "deadline") {
        return (a.application_end_date ?? "9999-12-31").localeCompare(
          b.application_end_date ?? "9999-12-31"
        );
      }
      if (sortBy === "organization") {
        return a.organization.localeCompare(b.organization);
      }
      if (sortBy === "title") {
        return formatPostTitle(a.post_name).localeCompare(formatPostTitle(b.post_name));
      }
      return b.first_discovered_at.localeCompare(a.first_discovered_at);
    });
  }, [
    activeTab,
    buckets,
    deadlineFilter,
    locationFilter,
    orgFilter,
    qualFilter,
    query,
    sortBy,
  ]);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;

    e.preventDefault();
    setActiveTab(TABS[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="space-y-8">
      {/* 4 Tabs below header */}
      <nav aria-label="Job categories" className="border-b border-[var(--rule)]">
        <div role="tablist" className="flex items-center gap-6 sm:gap-8 overflow-x-auto">
          {TABS.map((tab, idx) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.key)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative min-h-[44px] py-2.5 text-[14px] whitespace-nowrap cursor-pointer transition-colors ${
                  selected
                    ? "text-[var(--text)] font-semibold border-b-2 border-[var(--accent)] -mb-px"
                    : "editorial-link font-medium"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Headline */}
      <section className="space-y-6 pt-2">
        <h1 className="font-serif-editorial text-[34px] sm:text-[42px] font-medium tracking-[-0.025em] leading-[1.12] text-[var(--text)]">
          Find your next government IT job
        </h1>

        {/* Search input (underlined, no box) */}
        <div>
          <label htmlFor="job-search" className="sr-only">
            Search by title, organization or location
          </label>
          <input
            id="job-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, organization or location"
            className="editorial-search"
          />
        </div>

        {/* Text-only qualification choices */}
        <div
          role="group"
          aria-label="Filter by qualification"
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          {QUAL_CHOICES.map((qual) => {
            const active = qualFilter === qual;
            return (
              <button
                key={qual}
                type="button"
                aria-pressed={active}
                onClick={() => setQualFilter(active ? "" : qual)}
                className={`min-h-[44px] inline-flex items-center text-[14px] cursor-pointer transition-colors ${
                  active
                    ? "font-semibold text-[var(--text)] border-b-2 border-[var(--accent)]"
                    : "editorial-link font-normal"
                }`}
              >
                {qual}
              </button>
            );
          })}
        </div>

        {/* Native disclosure for More filters */}
        <details className="more-filters-disclosure">
          <summary className="editorial-link inline-flex items-center gap-2 min-h-[44px] text-[13px] font-medium cursor-pointer select-none">
            <span>More filters</span>
            <span aria-hidden="true" className="text-[11px]">
              ▾
            </span>
          </summary>

          <div className="pt-4 pb-2 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-[var(--rule)] mt-1">
            <div>
              <label
                htmlFor="filter-org"
                className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--muted)] mb-1"
              >
                Organization
              </label>
              <select
                id="filter-org"
                value={orgFilter}
                onChange={(e) => setOrgFilter(e.target.value)}
                className="editorial-select"
              >
                <option value="all">All organizations</option>
                {organizations.map((org) => (
                  <option key={org} value={org}>
                    {org}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-location"
                className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--muted)] mb-1"
              >
                Location
              </label>
              <select
                id="filter-location"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="editorial-select"
              >
                <option value="all">All locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-deadline"
                className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--muted)] mb-1"
              >
                Deadline
              </label>
              <select
                id="filter-deadline"
                value={deadlineFilter}
                onChange={(e) => setDeadlineFilter(e.target.value as DeadlineFilter)}
                className="editorial-select"
              >
                <option value="all">Any deadline</option>
                <option value="7d">Closing within 7 days</option>
                <option value="30d">Closing within 30 days</option>
                <option value="unspecified">Walk-in / unspecified</option>
              </select>
            </div>
          </div>
        </details>
      </section>

      {/* Result bar */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <p className="text-[13px] font-medium text-[var(--muted)] tabular-nums">
          {filteredVacancies.length} {filteredVacancies.length === 1 ? "job" : "jobs"}
        </p>

        <div>
          <label htmlFor="sort-jobs" className="sr-only">
            Sort jobs
          </label>
          <select
            id="sort-jobs"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="min-h-[44px] bg-transparent border-0 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer transition-colors text-right"
          >
            <option value="newest">Newest first</option>
            <option value="deadline">Deadline soonest</option>
            <option value="organization">Organization A–Z</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      {/* Job rows */}
      {filteredVacancies.length === 0 ? (
        <div className="border-t border-b border-[var(--rule)] py-12 text-center space-y-3">
          <p className="font-serif-editorial text-[20px] text-[var(--text)]">
            No matching jobs found
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setQualFilter("");
              setOrgFilter("all");
              setLocationFilter("all");
              setDeadlineFilter("all");
              setActiveTab("all");
            }}
            className="editorial-link min-h-[44px] px-3 text-[13px] font-medium underline underline-offset-4 cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--rule)] border-t border-b border-[var(--rule)]">
          {filteredVacancies.map((vacancy) => {
            const title = formatPostTitle(vacancy.post_name);
            const isNew = isAddedRecently(vacancy.first_discovered_at, 7);
            const metaParts = [
              getLocationLabel(vacancy),
              getQualificationLabel(vacancy),
              getSalaryLabel(vacancy),
            ].filter(Boolean);
            const applyHref =
              vacancy.application_url ||
              vacancy.official_notification_url ||
              `/job/${vacancy.vacancy_id}/`;
            const isExternal = applyHref.startsWith("http");
            const saved = isSaved(vacancy.vacancy_id);

            return (
              <li
                key={vacancy.vacancy_id}
                className="py-6 sm:py-7 px-1 -mx-1 transition-colors hover:bg-[var(--hover)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {isNew && (
                      <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.08em] uppercase text-[var(--accent)]">
                        <span className="new-dot" aria-hidden="true" />
                        <span>NEW</span>
                      </div>
                    )}

                    <h2 className="font-serif-editorial text-[22px] font-medium leading-[1.28] tracking-[-0.015em] text-[var(--text)]">
                      <Link
                        href={`/job/${vacancy.vacancy_id}`}
                        className="hover:text-[var(--accent)] transition-colors"
                      >
                        {title}
                      </Link>
                    </h2>

                    <p className="text-[14px] text-[var(--text)]">{vacancy.organization}</p>

                    {metaParts.length > 0 && (
                      <p className="text-[13px] text-[var(--muted)] pt-0.5">
                        {metaParts.join(" · ")}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 pt-1 sm:pt-0">
                    <a
                      href={applyHref}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      className="apply-btn"
                    >
                      <span>Apply now</span>
                      <span className="apply-arrow" aria-hidden="true">
                        →
                      </span>
                    </a>

                    <div className="flex items-center gap-4">
                      <Link
                        href={`/job/${vacancy.vacancy_id}`}
                        className="editorial-link min-h-[44px] inline-flex items-center px-1 text-[13px] font-medium"
                      >
                        Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSave(vacancy.vacancy_id)}
                        aria-pressed={saved}
                        className="save-btn"
                      >
                        {saved ? "Saved ✓" : "Save"}
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
