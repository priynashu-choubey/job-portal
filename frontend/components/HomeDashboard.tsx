"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPostTitle, formatTimestampIN, isArchivedClient } from "@/lib/format";
import type {
  NotificationRecord,
  SourceRecord,
  Vacancy,
  VacancyUpdate,
} from "@/lib/types";
import { RecruitmentListing } from "./RecruitmentListing";

interface HomeDashboardProps {
  vacancies: Vacancy[];
  notifications: NotificationRecord[];
  sources: SourceRecord[];
  updates?: VacancyUpdate[];
  closingSoonCount: number;
  lastUpdatedAt?: string | null;
}

type TabKey =
  | "all"
  | "permanent"
  | "contractual"
  | "outsourced"
  | "mp"
  | "project"
  | "notices";

const QUAL_FILTERS = ["B.Tech", "MCA", "BCA", "M.Tech", "Diploma"];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function HomeDashboard({
  vacancies,
  notifications,
  sources,
  updates = [],
  closingSoonCount,
  lastUpdatedAt,
}: HomeDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [qualFilter, setQualFilter] = useState("");
  const [mounted, setMounted] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentVacancies = useMemo(
    () => (mounted ? vacancies.filter((v) => !isArchivedClient(v)) : vacancies),
    [vacancies, mounted]
  );

  const buckets = useMemo(() => {
    const permanent = currentVacancies.filter(
      (v) =>
        v.employment_type === "Permanent Government Job" ||
        v.employment_type === "Regular PSU Job"
    );
    const contractual = currentVacancies.filter((v) => v.employment_type === "Contractual Job");
    const outsourced = currentVacancies.filter((v) => v.employment_type === "Outsourced Job");
    const mp = currentVacancies.filter((v) => v.state === "Madhya Pradesh");
    const project = currentVacancies.filter(
      (v) =>
        v.employment_type === "Project-Based Job" ||
        v.employment_type === "Apprenticeship / Internship" ||
        v.employment_type === "Unclassified / Needs Verification"
    );
    return { all: currentVacancies, permanent, contractual, outsourced, mp, project };
  }, [currentVacancies]);

  const relevantNotifications = useMemo(
    () => notifications.filter((n) => n.extraction_status !== "non_recruitment"),
    [notifications]
  );

  const tabs: { key: TabKey; label: string; count: number; route: string }[] = [
    { key: "all", label: "All Active", count: buckets.all.length, route: "/jobs" },
    { key: "permanent", label: "Permanent", count: buckets.permanent.length, route: "/permanent-jobs" },
    { key: "contractual", label: "Contractual", count: buckets.contractual.length, route: "/contractual-jobs" },
    { key: "outsourced", label: "Outsourced", count: buckets.outsourced.length, route: "/outsourcing-jobs" },
    { key: "mp", label: "Madhya Pradesh", count: buckets.mp.length, route: "/madhya-pradesh" },
    { key: "project", label: "Project", count: buckets.project.length, route: "/project-jobs" },
    { key: "notices", label: "Notices", count: relevantNotifications.length, route: "/notices" },
  ];

  const filteredVacancies = useMemo(() => {
    if (activeTab === "notices") return [];
    const list = buckets[activeTab];
    const q = query.trim().toLowerCase();
    const qual = qualFilter.trim().toLowerCase();
    return list.filter((v) => {
      if (q) {
        const hay = `${v.post_name} ${formatPostTitle(v.post_name)} ${v.organization} ${v.job_location} ${v.state} ${v.job_description}`.toLowerCase();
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
  }, [activeTab, buckets, query, qualFilter]);

  const filteredNotices = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? relevantNotifications.filter((n) =>
          `${n.title} ${n.organization}`.toLowerCase().includes(q)
        )
      : relevantNotifications;
    return list.slice(0, 20);
  }, [relevantNotifications, query]);

  const healthyCount = sources.filter((s) => s.health_status === "healthy").length;
  const degradedCount = sources.filter((s) => s.health_status === "degraded").length;
  const failedCount = sources.filter((s) => s.health_status === "failed").length;

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next =
        e.key === "ArrowRight"
          ? (idx + 1) % tabs.length
          : (idx - 1 + tabs.length) % tabs.length;
      setActiveTab(tabs[next].key);
      tabRefs.current[next]?.focus();
      tabRefs.current[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  const activeRoute = tabs.find((t) => t.key === activeTab)?.route ?? "/jobs";

  return (
    <div className="space-y-7">
      {/* Branded Hero Section + Custom Visual */}
      <section
        aria-labelledby="discovery-title"
        className="relative rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-5 sm:p-7 lg:p-8 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[var(--accent-glow)] blur-3xl opacity-45"
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 lg:gap-8 items-center">
          <div className="space-y-5 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--bg)] text-[11px] sm:text-[12px] font-mono tracking-wide text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)] shrink-0" aria-hidden="true" />
              <span>CS · IT · PSU · NIC · C&#8209;DAC</span>
            </div>

            <div className="space-y-2.5 max-w-2xl">
              <h1
                id="discovery-title"
                className="font-heading text-[28px] sm:text-[36px] lg:text-[40px] font-bold tracking-[-0.025em] leading-[1.12] text-[var(--text)]"
              >
                Technical Govt Jobs in India,{" "}
                <span className="text-[var(--accent-link)]">Verified Daily.</span>
              </h1>
              <p className="text-[15px] sm:text-[16px] leading-relaxed text-[var(--text-secondary)]">
                Permanent, PSU, contractual, and outsourced IT/CS openings parsed straight from{" "}
                {sources.length} official recruitment portals and PDF notices.
              </p>
            </div>

            <search className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = query.trim();
                  router.push(trimmed ? `/jobs?q=${encodeURIComponent(trimmed)}` : "/jobs");
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <label htmlFor="home-search-input" className="sr-only">
                  Search by designation, organization, qualification, skills, or location
                </label>
                <input
                  id="home-search-input"
                  name="q"
                  type="search"
                  value={query}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search designation, organization, qualification, skills, or location…"
                  className="w-full sm:w-auto sm:flex-1 min-w-0 h-12 border border-[var(--border)] rounded-[10px] px-4 text-[15px] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="h-12 px-4 border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--elevated)] text-[var(--text-secondary)] text-[14px] font-medium rounded-[10px] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="submit"
                  className="h-12 px-5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-semibold rounded-[10px] transition-colors shrink-0 cursor-pointer"
                >
                  Search Jobs
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-[var(--text-muted)] me-1">Qualifications:</span>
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
                      className={`px-3 py-1.5 rounded-[8px] border text-[13px] font-medium cursor-pointer transition-colors ${
                        active
                          ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text)]"
                          : "bg-[var(--bg)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--elevated)] hover:text-[var(--text)]"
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
                    className="text-[var(--accent-link)] hover:underline font-medium ms-2 cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </search>

            <p className="font-mono text-[12.5px] text-[var(--text-muted)] tabular-nums pt-1">
              {currentVacancies.length} active · {closingSoonCount} closing soon · {sources.length} portals
              {lastUpdatedAt ? ` · Updated ${formatTimestampIN(lastUpdatedAt)}` : ""}
            </p>
          </div>

          <figure className="rounded-[12px] overflow-hidden border border-[var(--border)] bg-[#0c0d0e]">
            <div className="h-[2px] w-full bg-[var(--accent)]" aria-hidden="true" />
            <img
              src={`${BASE_PATH}/images/hero-govit.jpg`}
              alt="Geometric dark charcoal archway wired with glowing bright orange verification nodes"
              width={1200}
              height={896}
              fetchPriority="high"
              decoding="async"
              className="w-full h-auto aspect-[4/3] object-cover block"
            />
            <figcaption className="px-4 py-2.5 border-t border-[#23262b] flex items-center justify-between gap-3 text-[12px] font-mono text-[#a8aaae]">
              <span className="inline-flex items-center gap-2 min-w-0 truncate">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0" aria-hidden="true" />
                <span className="truncate">Official PDF Source Verified</span>
              </span>
              <span className="text-[#ff7a2e] tabular-nums shrink-0">{sources.length} Portals</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Main Discovery Workspace + Compact Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-8 items-start">
        <div className="min-w-0 space-y-5">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] overflow-hidden">
            <div role="tablist" aria-label="Recruitment categories" className="gov-tablist">
              {tabs.map((tab, idx) => {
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
                    onClick={() => setActiveTab(tab.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className="gov-tab tabular-nums"
                  >
                    {tab.label} <span className="text-[var(--text-muted)] ms-1">{tab.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="space-y-4"
          >
            {activeTab === "notices" ? (
              filteredNotices.length === 0 ? (
                <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-10 text-center text-[14px] text-[var(--text-secondary)]">
                  No official notices match your filter.
                </div>
              ) : (
                <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] divide-y divide-[var(--border)]">
                  {filteredNotices.map((n) => (
                    <div
                      key={n.notification_id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--elevated)]/50 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <a
                          href={n.official_notification_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-heading text-[16px] font-semibold text-[var(--text)] hover:underline block break-words"
                        >
                          {n.title} ↗
                        </a>
                        <p className="text-[13px] text-[var(--text-secondary)]">
                          {n.organization} ·{" "}
                          <span className="font-mono text-[12px] text-[var(--text-muted)]">
                            {formatTimestampIN(n.first_discovered_at)}
                          </span>
                        </p>
                      </div>
                      <a
                        href={n.official_notification_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 border border-[var(--border)] bg-transparent hover:bg-[var(--elevated)] text-[var(--text)] rounded-[8px] text-[13px] font-medium shrink-0 text-center"
                      >
                        Official PDF ↗
                      </a>
                    </div>
                  ))}
                </div>
              )
            ) : filteredVacancies.length === 0 ? (
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-10 text-center space-y-3">
                <p className="font-heading text-[18px] font-semibold text-[var(--text)]">
                  No matching vacancies in this category
                </p>
                <p className="text-[14px] text-[var(--text-secondary)]">
                  Reset your filters or open the full searchable directory.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  {(activeTab !== "all" || query || qualFilter) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("all");
                        setQuery("");
                        setQualFilter("");
                      }}
                      className="px-4 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-semibold rounded-[8px] cursor-pointer"
                    >
                      Show All Active Jobs
                    </button>
                  )}
                  <Link
                    href={activeRoute}
                    className="px-4 py-2.5 border border-[var(--border)] bg-transparent hover:bg-[var(--elevated)] text-[var(--text)] text-[14px] font-medium rounded-[8px]"
                  >
                    Open Full Directory →
                  </Link>
                </div>
              </div>
            ) : (
              filteredVacancies.map((v) => <RecruitmentListing key={v.vacancy_id} vacancy={v} />)
            )}
          </div>

          <div className="flex items-center justify-between pt-2 text-[14px]">
            <span className="text-[var(--text-muted)]">
              Need full filters, sorting, or table view?
            </span>
            <Link
              href={activeRoute}
              className="text-[var(--accent-link)] hover:underline font-medium"
            >
              Open Full {tabs.find((t) => t.key === activeTab)?.label} Directory →
            </Link>
          </div>
        </div>

        <aside aria-label="Directory navigation and source health" className="space-y-5">
          <section className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 space-y-3">
            <h2 className="font-heading text-[14px] font-semibold text-[var(--text)]">
              Browse Directories
            </h2>
            <ul className="divide-y divide-[var(--border)] text-[14px]">
              {[
                { href: "/jobs", label: "All Active Jobs", count: currentVacancies.length },
                { href: "/permanent-jobs", label: "Permanent & PSU", count: buckets.permanent.length },
                { href: "/contractual-jobs", label: "Contractual", count: buckets.contractual.length },
                { href: "/outsourcing-jobs", label: "Outsourced", count: buckets.outsourced.length },
                { href: "/madhya-pradesh", label: "Madhya Pradesh", count: buckets.mp.length },
                { href: "/closing-soon", label: "Closing Soon", count: closingSoonCount, warn: true },
                { href: "/organizations", label: "Organizations", count: sources.length },
                { href: "/notices", label: "Notices & PDFs", count: notifications.length },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="py-2.5 flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                  >
                    <span>{item.label}</span>
                    <span
                      className={`font-mono text-[13px] tabular-nums ${
                        item.warn && item.count > 0 ? "text-[var(--warning)]" : "text-[var(--text-muted)]"
                      }`}
                    >
                      {item.count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[14px] font-semibold text-[var(--text)]">
                Source Health
              </h2>
              <Link href="/sources" className="text-[13px] text-[var(--accent-link)] hover:underline">
                View all
              </Link>
            </div>
            <dl className="divide-y divide-[var(--border)] text-[13px] tabular-nums">
              <div className="py-2 flex items-center justify-between">
                <dt className="text-[var(--success)]">Healthy</dt>
                <dd className="font-mono text-[var(--text)]">{healthyCount}</dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-[var(--warning)]">Degraded</dt>
                <dd className="font-mono text-[var(--text)]">{degradedCount}</dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-[var(--error)]">Failed</dt>
                <dd className="font-mono text-[var(--text)]">{failedCount}</dd>
              </div>
            </dl>
          </section>

          {updates.length > 0 && (
            <section className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-[14px] font-semibold text-[var(--text)]">
                  Recent Corrigenda
                </h2>
                <Link href="/notices" className="text-[13px] text-[var(--accent-link)] hover:underline">
                  All notices
                </Link>
              </div>
              <ul className="divide-y divide-[var(--border)] text-[13px]">
                {updates.slice(0, 4).map((u) => (
                  <li key={u.update_id} className="py-2.5 space-y-1">
                    <a
                      href={u.official_notification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--text)] hover:underline font-medium block break-words"
                    >
                      {u.title} ↗
                    </a>
                    <p className="text-[12px] text-[var(--text-muted)]">
                      {u.organization}
                      {u.extended_end_date ? ` · Extended to ${u.extended_end_date}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
