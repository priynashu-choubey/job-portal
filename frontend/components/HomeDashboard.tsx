"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { formatPostTitle, formatTimestampIN } from "@/lib/format";
import type { NotificationRecord, SourceRecord, Vacancy } from "@/lib/types";
import { RecruitmentListing } from "./RecruitmentListing";

interface HomeDashboardProps {
  vacancies: Vacancy[];
  notifications: NotificationRecord[];
  sources: SourceRecord[];
  closingSoonCount: number;
  lastUpdatedAt: string | null;
}

type TabKey =
  | "all"
  | "permanent"
  | "contractual"
  | "outsourced"
  | "mp"
  | "project"
  | "notices";

type SortKey = "added" | "updated" | "deadline" | "organization" | "title";

const QUAL_FILTERS = ["B.Tech", "MCA", "BCA", "M.Tech", "Diploma"];

export function HomeDashboard({
  vacancies,
  notifications,
  sources,
  closingSoonCount,
  lastUpdatedAt,
}: HomeDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [qualFilter, setQualFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("added");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const buckets = useMemo(() => {
    const permanent = vacancies.filter(
      (v) =>
        v.employment_type === "Permanent Government Job" ||
        v.employment_type === "Regular PSU Job"
    );
    const contractual = vacancies.filter((v) => v.employment_type === "Contractual Job");
    const outsourced = vacancies.filter((v) => v.employment_type === "Outsourced Job");
    const mp = vacancies.filter((v) => v.state === "Madhya Pradesh");
    const project = vacancies.filter(
      (v) =>
        v.employment_type === "Project-Based Job" ||
        v.employment_type === "Apprenticeship / Internship" ||
        v.employment_type === "Unclassified / Needs Verification"
    );
    return { all: vacancies, permanent, contractual, outsourced, mp, project };
  }, [vacancies]);

  const categories: { key: TabKey; label: string; count: number; route: string }[] = [
    { key: "all", label: "All Active Jobs", count: buckets.all.length, route: "/jobs" },
    { key: "permanent", label: "Permanent & PSU", count: buckets.permanent.length, route: "/permanent-jobs" },
    { key: "contractual", label: "Contractual", count: buckets.contractual.length, route: "/contractual-jobs" },
    { key: "outsourced", label: "Outsourced", count: buckets.outsourced.length, route: "/outsourcing-jobs" },
    { key: "mp", label: "Madhya Pradesh", count: buckets.mp.length, route: "/madhya-pradesh" },
    { key: "project", label: "Project & Trainee", count: buckets.project.length, route: "/project-jobs" },
    { key: "notices", label: "Official PDFs & Notices", count: notifications.length, route: "/notices" },
  ];

  const filteredVacancies = useMemo(() => {
    if (activeTab === "notices") return [];
    const list = buckets[activeTab];
    const q = query.trim().toLowerCase();
    const qual = qualFilter.trim().toLowerCase();

    const matched = list.filter((v) => {
      if (q) {
        const hay = `${v.post_name} ${formatPostTitle(v.post_name)} ${v.organization} ${v.organization_category} ${v.employment_type} ${v.department} ${v.job_location} ${v.state} ${v.job_description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (qual) {
        const ql = [...v.qualification, ...v.eligible_degrees, ...v.eligible_branches]
          .join(" ")
          .toLowerCase();
        if (!ql.includes(qual)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "updated") return b.last_updated_at.localeCompare(a.last_updated_at);
      if (sortBy === "deadline") {
        return (a.application_end_date ?? "9999-12-31").localeCompare(
          b.application_end_date ?? "9999-12-31"
        );
      }
      if (sortBy === "organization") return a.organization.localeCompare(b.organization);
      if (sortBy === "title") {
        return formatPostTitle(a.post_name).localeCompare(formatPostTitle(b.post_name));
      }
      return b.first_discovered_at.localeCompare(a.first_discovered_at);
    });
  }, [activeTab, buckets, query, qualFilter, sortBy]);

  const filteredNotices = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? notifications.filter((n) => `${n.title} ${n.organization}`.toLowerCase().includes(q))
      : notifications;
    return list.slice(0, 25);
  }, [notifications, query]);

  const topOrganizations = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of vacancies) {
      map.set(v.organization, (map.get(v.organization) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6);
  }, [vacancies]);

  const healthyCount = sources.filter((s) => s.health_status === "healthy").length;
  const degradedCount = sources.filter((s) => s.health_status === "degraded").length;
  const failedCount = sources.filter((s) => s.health_status === "failed").length;

  const selectCategory = (key: TabKey, idx: number) => {
    setActiveTab(key);
    tabRefs.current[idx]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next =
        e.key === "ArrowRight"
          ? (idx + 1) % categories.length
          : (idx - 1 + categories.length) % categories.length;
      setActiveTab(categories[next].key);
      tabRefs.current[next]?.focus();
      tabRefs.current[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  const currentCategory = categories.find((c) => c.key === activeTab) ?? categories[0];

  return (
    <div className="space-y-8">
      {/* Section A: Editorial Portal Introduction */}
      <section aria-labelledby="portal-heading" className="border-b border-[#DDE1E5] pb-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="font-heading text-[12px] font-medium text-[#596575] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>National Technical Recruitment Directory</span>
              <span aria-hidden="true">·</span>
              <strong className="font-semibold text-[#17212B]">
                {vacancies.length} active opportunities
              </strong>
              {closingSoonCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link href="/closing-soon" className="text-[#9A681B] hover:underline font-medium">
                    {closingSoonCount} closing within 7 days
                  </Link>
                </>
              )}
              {lastUpdatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Last verified {formatTimestampIN(lastUpdatedAt)}</span>
                </>
              )}
            </p>

            <h1
              id="portal-heading"
              className="font-heading text-[28px] sm:text-[34px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]"
            >
              Government CS &amp; IT Recruitment
            </h1>

            <p className="text-[15px] text-[#596575] leading-[1.55]">
              Structured directory of Computer Science, Information Technology, and engineering
              vacancies from Central ministries, PSUs, research institutions, and Madhya Pradesh
              portals—every record linked directly to its official notification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[13px] font-heading shrink-0">
            <Link
              href="/jobs"
              className="px-4 py-2 bg-[#174A7E] text-white font-semibold rounded-sm hover:bg-[#10375E] transition-colors"
            >
              Full Directory Search →
            </Link>
            <Link
              href="/sources"
              className="px-3.5 py-2 border border-[#DDE1E5] bg-[#FFFFFF] text-[#17212B] font-medium rounded-sm hover:border-[#174A7E] hover:text-[#174A7E] transition-colors"
            >
              {sources.length} Official Sources
            </Link>
          </div>
        </div>

        <search className="space-y-3 pt-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = query.trim();
              router.push(trimmed ? `/jobs?q=${encodeURIComponent(trimmed)}` : "/jobs");
            }}
            className="flex flex-col sm:flex-row gap-2.5 max-w-4xl"
          >
            <label htmlFor="home-directory-search" className="sr-only">
              Search recruitment directory by role, organization, skill, qualification, or location
            </label>
            <input
              id="home-directory-search"
              name="q"
              type="search"
              value={query}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search role, organization, qualification, skill, or location…"
              className="flex-1 min-w-0 border border-[#DDE1E5] rounded-sm px-3.5 py-2.5 text-[14px] bg-[#FFFFFF] text-[#17212B] placeholder:text-[#596575] focus:border-[#174A7E]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="px-3.5 py-2.5 border border-[#DDE1E5] bg-[#FFFFFF] text-[#17212B] text-[13px] font-heading font-medium rounded-sm hover:bg-[#F0F2F3] cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#17212B] text-white text-[13px] font-heading font-semibold rounded-sm hover:bg-[#174A7E] transition-colors shrink-0 cursor-pointer"
            >
              Search All Fields
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-[12px] font-heading">
            <span className="text-[#596575] font-medium me-1">Quick qualification filter:</span>
            {QUAL_FILTERS.map((q) => {
              const active = qualFilter === q;
              return (
                <button
                  key={q}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setQualFilter(active ? "" : q);
                    if (activeTab === "notices") setActiveTab("all");
                  }}
                  className={`px-2.5 py-1 rounded-sm border font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#174A7E] text-white border-[#174A7E]"
                      : "bg-[#FFFFFF] text-[#17212B] border-[#DDE1E5] hover:border-[#174A7E] hover:text-[#174A7E]"
                  }`}
                >
                  {q}
                </button>
              );
            })}
            {(qualFilter || query) && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setQualFilter("");
                }}
                className="text-[#174A7E] hover:underline font-medium ms-2 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </search>
      </section>

      {/* Section B: Compact Recruitment Overview Index */}
      <section aria-labelledby="overview-index-heading" className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="overview-index-heading"
            className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]"
          >
            Recruitment Overview
          </h2>
          <Link
            href="/qualifications"
            className="font-heading text-[12px] text-[#174A7E] hover:underline"
          >
            Browse by degree →
          </Link>
        </div>

        <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-[#DDE1E5]">
          {categories.map((cat, idx) => {
            const selected = activeTab === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => selectCategory(cat.key, idx)}
                className={`text-left px-3.5 py-3 transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#F0F2F3] border-b-2 border-b-[#174A7E]"
                    : "hover:bg-[#F7F7F5]"
                }`}
              >
                <span className="block font-heading text-[12px] font-medium text-[#596575] truncate">
                  {cat.label}
                </span>
                <span className="mt-1 flex items-baseline justify-between gap-2">
                  <span
                    className={`font-heading text-[20px] font-semibold tabular-nums ${
                      selected ? "text-[#174A7E]" : "text-[#17212B]"
                    }`}
                  >
                    {cat.count}
                  </span>
                  <span className="font-heading text-[11px] text-[#174A7E]">
                    {selected ? "Active" : "View"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section C & D: 75% Discovery Column + 25% Supplementary Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section
          aria-labelledby="discovery-heading"
          className="lg:col-span-9 min-w-0 bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-4 border-b border-[#DDE1E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="discovery-heading"
                className="font-heading text-[20px] font-semibold text-[#17212B]"
              >
                {currentCategory.label}
              </h2>
              <p className="font-heading text-[12px] text-[#596575] tabular-nums mt-0.5">
                {activeTab === "notices"
                  ? `Showing ${filteredNotices.length} of ${notifications.length} official notices`
                  : `Showing ${filteredVacancies.length} matching recruitment record${
                      filteredVacancies.length === 1 ? "" : "s"
                    }`}
              </p>
            </div>

            {activeTab !== "notices" && (
              <label
                htmlFor="home-sort-select"
                className="flex items-center gap-2 font-heading text-[12px] text-[#596575]"
              >
                <span>Sort:</span>
                <select
                  id="home-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 bg-[#FFFFFF] text-[#17212B] text-[12px]"
                >
                  <option value="added">Recently added</option>
                  <option value="updated">Recently updated</option>
                  <option value="deadline">Closing soon</option>
                  <option value="organization">Organization (A–Z)</option>
                  <option value="title">Title (A–Z)</option>
                </select>
              </label>
            )}
          </div>

          <div role="tablist" aria-label="Recruitment categories" className="gov-tablist">
            {categories.map((tab, idx) => {
              const selected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectCategory(tab.key, idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className="gov-tab tabular-nums"
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="divide-y divide-[#DDE1E5]"
          >
            {activeTab === "notices" ? (
              filteredNotices.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="font-heading text-[15px] font-medium text-[#17212B]">
                    No matching official notices
                  </p>
                  <p className="text-[13px] text-[#596575]">
                    Clear your keyword filter or view the full notices archive.
                  </p>
                </div>
              ) : (
                filteredNotices.map((n) => (
                  <div
                    key={n.notification_id}
                    className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F7F5]/75 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <a
                        href={n.official_notification_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-heading text-[15px] font-semibold text-[#174A7E] hover:underline block break-words"
                      >
                        {n.title} ↗
                      </a>
                      <p className="text-[13px] text-[#596575] tabular-nums">
                        {n.organization}
                        {" · "}
                        Discovered {formatTimestampIN(n.first_discovered_at)}
                        {" · "}
                        {n.verification_status}
                      </p>
                    </div>
                    <a
                      href={n.official_notification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 border border-[#DDE1E5] bg-[#FFFFFF] text-[#174A7E] font-heading text-[12px] font-semibold rounded-sm hover:border-[#174A7E] shrink-0 text-center"
                    >
                      Open PDF ↗
                    </a>
                  </div>
                ))
              )
            ) : filteredVacancies.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="font-heading text-[15px] font-semibold text-[#17212B]">
                  No active vacancies match this selection
                </p>
                <p className="text-[13px] text-[#596575] max-w-md mx-auto">
                  This category currently has {currentCategory.count} active indexed opening
                  {currentCategory.count === 1 ? "" : "s"}, or your search/qualification filter
                  excluded them.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {(query || qualFilter || activeTab !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("all");
                        setQuery("");
                        setQualFilter("");
                      }}
                      className="px-4 py-2 bg-[#174A7E] text-white text-[12px] font-heading font-semibold rounded-sm hover:bg-[#10375E] cursor-pointer"
                    >
                      Show All Active Jobs
                    </button>
                  )}
                  <Link
                    href={currentCategory.route}
                    className="px-4 py-2 border border-[#DDE1E5] bg-[#FFFFFF] text-[#17212B] text-[12px] font-heading font-medium rounded-sm hover:border-[#174A7E]"
                  >
                    Open {currentCategory.label} Page →
                  </Link>
                </div>
              </div>
            ) : (
              filteredVacancies.map((v) => <RecruitmentListing key={v.vacancy_id} vacancy={v} />)
            )}
          </div>

          <div className="bg-[#F0F2F3] border-t border-[#DDE1E5] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[12px] font-heading">
            <span className="text-[#596575]">
              Filter by organization, state, deadline window, or active status:
            </span>
            <Link href={currentCategory.route} className="text-[#174A7E] font-semibold hover:underline">
              Open Dedicated {currentCategory.label} Directory →
            </Link>
          </div>
        </section>

        {/* Section D: Supplementary Information Sidebar */}
        <aside aria-label="Supplementary directory information" className="lg:col-span-3 space-y-5">
          <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-4 space-y-3">
            <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575] border-b border-[#DDE1E5] pb-2">
              Browse Categories
            </h2>
            <ul className="divide-y divide-[#F0F2F3] text-[13px] font-heading">
              {[
                { href: "/jobs", label: "All Active Jobs", count: vacancies.length },
                { href: "/permanent-jobs", label: "Permanent & PSU", count: buckets.permanent.length },
                { href: "/contractual-jobs", label: "Contractual", count: buckets.contractual.length },
                { href: "/outsourcing-jobs", label: "Outsourced", count: buckets.outsourced.length },
                { href: "/madhya-pradesh", label: "Madhya Pradesh", count: buckets.mp.length },
                { href: "/project-jobs", label: "Project & Trainee", count: buckets.project.length },
                { href: "/closing-soon", label: "Closing Soon (7d)", count: closingSoonCount, amber: true },
                { href: "/archive", label: "Closed Archive", count: null },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="py-2 flex items-center justify-between gap-2 text-[#17212B] hover:text-[#174A7E] transition-colors"
                  >
                    <span>{item.label}</span>
                    <span
                      className={`tabular-nums text-[12px] font-semibold ${
                        item.amber && item.count ? "text-[#9A681B]" : "text-[#596575]"
                      }`}
                    >
                      {item.count !== null ? item.count : "View →"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#DDE1E5] pb-2">
              <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
                Active Organizations
              </h2>
              <Link href="/organizations" className="font-heading text-[12px] text-[#174A7E] hover:underline">
                All ({sources.length})
              </Link>
            </div>
            {topOrganizations.length === 0 ? (
              <p className="text-[12px] text-[#596575]">No active organizations currently listed.</p>
            ) : (
              <ul className="divide-y divide-[#F0F2F3] text-[13px]">
                {topOrganizations.map(([org, count]) => (
                  <li key={org}>
                    <Link
                      href={`/jobs?q=${encodeURIComponent(org.split(" (")[0])}`}
                      className="py-2 flex items-baseline justify-between gap-2 hover:text-[#174A7E]"
                    >
                      <span className="text-[#17212B] truncate min-w-0">{org}</span>
                      <span className="font-heading text-[12px] font-semibold text-[#596575] tabular-nums shrink-0">
                        {count}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#DDE1E5] pb-2">
              <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
                Source Health
              </h2>
              <Link href="/sources" className="font-heading text-[12px] text-[#174A7E] hover:underline">
                Details →
              </Link>
            </div>
            <dl className="divide-y divide-[#F0F2F3] text-[13px] font-heading tabular-nums">
              <div className="py-1.5 flex items-center justify-between">
                <dt className="text-[#23734D] font-medium">Healthy</dt>
                <dd className="font-semibold text-[#17212B]">{healthyCount}</dd>
              </div>
              <div className="py-1.5 flex items-center justify-between">
                <dt className="text-[#9A681B] font-medium">Degraded / Partial</dt>
                <dd className="font-semibold text-[#17212B]">{degradedCount}</dd>
              </div>
              <div className="py-1.5 flex items-center justify-between">
                <dt className="text-[#B13C3C] font-medium">Failed / Restricted</dt>
                <dd className="font-semibold text-[#17212B]">{failedCount}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#DDE1E5] pb-2">
              <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
                Recent Official Notices
              </h2>
              <Link href="/notices" className="font-heading text-[12px] text-[#174A7E] hover:underline">
                All ({notifications.length})
              </Link>
            </div>
            <ul className="divide-y divide-[#F0F2F3] space-y-2 text-[12px]">
              {notifications.slice(0, 4).map((n) => (
                <li key={n.notification_id} className="pt-2 first:pt-0">
                  <a
                    href={n.official_notification_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#174A7E] hover:underline block leading-snug"
                  >
                    {n.title} ↗
                  </a>
                  <span className="text-[#596575] block mt-0.5">{n.organization}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
