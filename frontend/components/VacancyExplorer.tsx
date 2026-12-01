"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  formatDateIN,
  formatPostTitle,
  formatSalary,
  formatVerificationLabel,
  isArchivedClient,
  isClosingSoonClient,
} from "@/lib/format";
import type { Vacancy } from "@/lib/types";
import { RecruitmentListing } from "./RecruitmentListing";
import { SaveJobButton } from "./SaveJobButton";

interface VacancyExplorerProps {
  vacancies: Vacancy[];
  title: string;
  subtitle?: string;
  initialState?: string;
  initialEmployment?: string;
  enableStatusFilter?: boolean;
  defaultStatus?: "active" | "all" | "closed";
}

type SortOption = "added" | "updated" | "deadline" | "organization" | "title" | "salary";
type DeadlineOption = "" | "7d" | "30d" | "specified";
type StatusOption = "active" | "all" | "closed";
type ViewMode = "list" | "table";

const PAGE_SIZE = 15;
const QUICK_QUALS = ["B.Tech", "MCA", "BCA", "M.Tech", "Diploma"];
const RELEVANCE_OPTIONS = [
  { value: "", label: "All disciplines" },
  { value: "HIGH", label: "HIGH (Core CS/IT)" },
  { value: "MEDIUM", label: "MEDIUM" },
  { value: "LOW", label: "LOW" },
];

function VacancyExplorerSkeleton({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <section className="space-y-6" aria-busy="true">
      <div className="border-b border-[var(--border)] pb-5 space-y-1">
        <h1 className="font-heading text-[28px] sm:text-[34px] font-semibold tracking-[-0.02em] text-[var(--text)]">
          {title}
        </h1>
        {subtitle && <p className="text-[15px] text-[var(--text-secondary)]">{subtitle}</p>}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[245px_minmax(0,1fr)] gap-7 items-start">
        <div className="hidden lg:block h-96 bg-[var(--card)] border border-[var(--border)] rounded-[12px] animate-pulse" />
        <div className="space-y-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 bg-[var(--card)] border border-[var(--border)] rounded-[12px] animate-pulse"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function VacancyExplorer(props: VacancyExplorerProps) {
  return (
    <Suspense fallback={<VacancyExplorerSkeleton title={props.title} subtitle={props.subtitle} />}>
      <VacancyExplorerInner {...props} />
    </Suspense>
  );
}

function VacancyExplorerInner({
  vacancies,
  title,
  subtitle,
  initialState = "",
  initialEmployment = "",
  enableStatusFilter = false,
  defaultStatus = "all",
}: VacancyExplorerProps) {
  const searchParams = useSearchParams();
  const captionId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterDialogRef = useRef<HTMLDialogElement>(null);
  const filterSheetRef = useRef<HTMLDivElement>(null);
  const [hydrated, setHydrated] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const initialSortParam = searchParams.get("sort");
  const resolvedInitialSort: SortOption =
    initialSortParam === "updated" ||
    initialSortParam === "deadline" ||
    initialSortParam === "organization" ||
    initialSortParam === "title" ||
    initialSortParam === "salary"
      ? initialSortParam
      : "added";
  const initialStatusParam = searchParams.get("status");
  const resolvedInitialStatus: StatusOption =
    enableStatusFilter &&
    (initialStatusParam === "active" || initialStatusParam === "all" || initialStatusParam === "closed")
      ? initialStatusParam
      : defaultStatus;
  const initialRelParam = searchParams.get("rel");
  const resolvedRel =
    initialRelParam === "HIGH" || initialRelParam === "MEDIUM" || initialRelParam === "LOW"
      ? initialRelParam
      : "";
  const initialDlParam = searchParams.get("deadline");
  const resolvedDl: DeadlineOption =
    initialDlParam === "7d" || initialDlParam === "30d" || initialDlParam === "specified"
      ? initialDlParam
      : "";
  const initialPageNum = Number(searchParams.get("page"));

  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [qualification, setQualification] = useState(() => searchParams.get("qual") || "");
  const [employment, setEmployment] = useState(
    () => (!initialEmployment ? searchParams.get("type") || "" : initialEmployment)
  );
  const [organization, setOrganization] = useState(() => searchParams.get("org") || "");
  const [stateFilter, setStateFilter] = useState(
    () => (!initialState ? searchParams.get("state") || "" : initialState)
  );
  const [relevance, setRelevance] = useState(resolvedRel);
  const [category, setCategory] = useState(() => searchParams.get("cat") || "");
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineOption>(resolvedDl);
  const [statusFilter, setStatusFilter] = useState<StatusOption>(resolvedInitialStatus);
  const [sortBy, setSortBy] = useState<SortOption>(resolvedInitialSort);
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => (searchParams.get("view") === "table" ? "table" : "list")
  );
  const [page, setPage] = useState(
    () => (Number.isInteger(initialPageNum) && initialPageNum > 0 ? initialPageNum : 1)
  );

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    const dialog = filterDialogRef.current;
    if (!dialog) return;
    if (mobileFiltersOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileFiltersOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileFiltersOpen]);

  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (qualification.trim()) params.set("qual", qualification.trim());
    if (employment && employment !== initialEmployment) params.set("type", employment);
    if (organization) params.set("org", organization);
    if (stateFilter && stateFilter !== initialState) params.set("state", stateFilter);
    if (relevance) params.set("rel", relevance);
    if (category) params.set("cat", category);
    if (deadlineFilter) params.set("deadline", deadlineFilter);
    if (enableStatusFilter && statusFilter !== defaultStatus) params.set("status", statusFilter);
    if (sortBy !== "added") params.set("sort", sortBy);
    if (viewMode !== "list") params.set("view", viewMode);
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [
    hydrated,
    query,
    qualification,
    employment,
    organization,
    stateFilter,
    relevance,
    category,
    deadlineFilter,
    statusFilter,
    sortBy,
    viewMode,
    page,
    initialState,
    initialEmployment,
    enableStatusFilter,
    defaultStatus,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const options = useMemo(() => {
    const unique = (vals: string[]) => Array.from(new Set(vals.filter(Boolean))).sort();
    return {
      employmentTypes: unique(vacancies.map((v) => v.employment_type)),
      organizations: unique(vacancies.map((v) => v.organization)),
      states: unique(vacancies.map((v) => v.state)),
      categories: unique(vacancies.map((v) => v.organization_category)),
    };
  }, [vacancies]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qual = qualification.trim().toLowerCase();

    const list = vacancies.filter((v) => {
      if (enableStatusFilter) {
        const archived = isArchivedClient(v);
        if (statusFilter === "active" && archived) return false;
        if (statusFilter === "closed" && !archived) return false;
      }
      if (q) {
        const hay = [
          v.post_name,
          formatPostTitle(v.post_name),
          v.organization,
          v.organization_category,
          v.employment_type,
          v.department,
          v.job_description,
          v.job_location,
          v.state,
          ...v.qualification,
          ...v.eligible_degrees,
          ...v.eligible_branches,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (employment && v.employment_type !== employment) return false;
      if (organization && v.organization !== organization) return false;
      if (stateFilter && v.state !== stateFilter) return false;
      if (relevance && v.it_relevance !== relevance) return false;
      if (category && v.organization_category !== category) return false;
      if (deadlineFilter === "7d" && !isClosingSoonClient(v, 7)) return false;
      if (deadlineFilter === "30d" && !isClosingSoonClient(v, 30)) return false;
      if (deadlineFilter === "specified" && !v.application_end_date) return false;
      if (qual) {
        const qList = [...v.qualification, ...v.eligible_degrees, ...v.eligible_branches]
          .join(" ")
          .toLowerCase();
        if (!qList.includes(qual)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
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
      if (sortBy === "salary") {
        return (b.salary_max ?? b.salary_min ?? 0) - (a.salary_max ?? a.salary_min ?? 0);
      }
      return b.first_discovered_at.localeCompare(a.first_discovered_at);
    });
  }, [
    vacancies,
    enableStatusFilter,
    statusFilter,
    query,
    employment,
    organization,
    stateFilter,
    relevance,
    category,
    deadlineFilter,
    qualification,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const resetFilters = () => {
    setQuery("");
    setQualification("");
    setEmployment(initialEmployment);
    setOrganization("");
    setStateFilter(initialState);
    setRelevance("");
    setCategory("");
    setDeadlineFilter("");
    setStatusFilter(defaultStatus);
    setSortBy("added");
    setPage(1);
  };

  const activeFilters: { key: string; label: string; clear: () => void }[] = [];
  if (query.trim()) activeFilters.push({ key: "q", label: `Search: "${query.trim()}"`, clear: () => { setQuery(""); setPage(1); } });
  if (qualification.trim()) activeFilters.push({ key: "qual", label: `Qualification: ${qualification.trim()}`, clear: () => { setQualification(""); setPage(1); } });
  if (employment && employment !== initialEmployment) activeFilters.push({ key: "type", label: `Type: ${employment}`, clear: () => { setEmployment(initialEmployment); setPage(1); } });
  if (organization) activeFilters.push({ key: "org", label: `Organization: ${organization}`, clear: () => { setOrganization(""); setPage(1); } });
  if (stateFilter && stateFilter !== initialState) activeFilters.push({ key: "state", label: `Location: ${stateFilter}`, clear: () => { setStateFilter(initialState); setPage(1); } });
  if (relevance) activeFilters.push({ key: "rel", label: `IT Relevance: ${relevance}`, clear: () => { setRelevance(""); setPage(1); } });
  if (category) activeFilters.push({ key: "cat", label: `Category: ${category}`, clear: () => { setCategory(""); setPage(1); } });
  if (deadlineFilter) {
    const dlMap: Record<string, string> = { "7d": "Closing in 7 days", "30d": "Closing in 30 days", specified: "Deadline specified" };
    activeFilters.push({ key: "dl", label: dlMap[deadlineFilter], clear: () => { setDeadlineFilter(""); setPage(1); } });
  }
  if (enableStatusFilter && statusFilter !== defaultStatus) {
    activeFilters.push({ key: "status", label: `Status: ${statusFilter}`, clear: () => { setStatusFilter(defaultStatus); setPage(1); } });
  }

  const controlClass =
    "w-full h-10 border border-[var(--border)] rounded-[8px] px-3 text-[14px] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]";

  const renderFilterControls = (idPrefix: string) => (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor={`${idPrefix}-search`} className="block text-[13px] font-medium text-[var(--text)]">
          Keyword
        </label>
        <input
          ref={idPrefix === "desk" ? searchInputRef : undefined}
          id={`${idPrefix}-search`}
          name="q"
          type="search"
          value={query}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Designation, org, skill…"
          className={controlClass}
        />
      </div>

      <details open className="group border-t border-[var(--border)] pt-3 space-y-2.5">
        <summary className="cursor-pointer text-[13px] font-semibold text-[var(--text)] select-none list-none flex items-center justify-between">
          <span>Qualification</span>
          <span className="text-[var(--text-muted)] text-[12px] group-open:hidden">+</span>
          <span className="text-[var(--text-muted)] text-[12px] hidden group-open:inline">−</span>
        </summary>
        <input
          id={`${idPrefix}-qual`}
          name="qual"
          type="text"
          value={qualification}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setQualification(e.target.value);
            setPage(1);
          }}
          placeholder="e.g. B.Tech, MCA…"
          className={controlClass}
        />
        <div className="flex flex-wrap gap-1.5">
          {QUICK_QUALS.map((q) => {
            const active = qualification.toLowerCase() === q.toLowerCase();
            return (
              <button
                key={q}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setQualification(active ? "" : q);
                  setPage(1);
                }}
                className={`px-2.5 py-1 text-[12px] rounded-[6px] border font-medium cursor-pointer transition-colors ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--text)] border-[var(--accent)]"
                    : "bg-[var(--bg)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {q}
              </button>
            );
          })}
        </div>
      </details>

      <details open className="group border-t border-[var(--border)] pt-3 space-y-3">
        <summary className="cursor-pointer text-[13px] font-semibold text-[var(--text)] select-none list-none flex items-center justify-between">
          <span>Category &amp; Organization</span>
          <span className="text-[var(--text-muted)] text-[12px] group-open:hidden">+</span>
          <span className="text-[var(--text-muted)] text-[12px] hidden group-open:inline">−</span>
        </summary>
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-emp`} className="block text-[12px] text-[var(--text-secondary)]">
            Employment Type
          </label>
          <select
            id={`${idPrefix}-emp`}
            value={employment}
            onChange={(e) => {
              setEmployment(e.target.value);
              setPage(1);
            }}
            className={controlClass}
          >
            <option value="">All types</option>
            {options.employmentTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-org`} className="block text-[12px] text-[var(--text-secondary)]">
            Organization
          </label>
          <select
            id={`${idPrefix}-org`}
            value={organization}
            onChange={(e) => {
              setOrganization(e.target.value);
              setPage(1);
            }}
            className={controlClass}
          >
            <option value="">All organizations</option>
            {options.organizations.map((org) => (
              <option key={org} value={org}>{org}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-cat`} className="block text-[12px] text-[var(--text-secondary)]">
            Organization Category
          </label>
          <select
            id={`${idPrefix}-cat`}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className={controlClass}
          >
            <option value="">All sectors</option>
            {options.categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </details>

      <details open className="group border-t border-[var(--border)] pt-3 space-y-3">
        <summary className="cursor-pointer text-[13px] font-semibold text-[var(--text)] select-none list-none flex items-center justify-between">
          <span>Location, Deadline &amp; Status</span>
          <span className="text-[var(--text-muted)] text-[12px] group-open:hidden">+</span>
          <span className="text-[var(--text-muted)] text-[12px] hidden group-open:inline">−</span>
        </summary>
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-state`} className="block text-[12px] text-[var(--text-secondary)]">
            State / Region
          </label>
          <select
            id={`${idPrefix}-state`}
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setPage(1);
            }}
            className={controlClass}
          >
            <option value="">All locations</option>
            {options.states.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-deadline`} className="block text-[12px] text-[var(--text-secondary)]">
            Application Deadline
          </label>
          <select
            id={`${idPrefix}-deadline`}
            value={deadlineFilter}
            onChange={(e) => {
              setDeadlineFilter(e.target.value as DeadlineOption);
              setPage(1);
            }}
            className={controlClass}
          >
            <option value="">Any deadline</option>
            <option value="7d">Closing within 7 days</option>
            <option value="30d">Closing within 30 days</option>
            <option value="specified">Deadline specified only</option>
          </select>
        </div>

        {enableStatusFilter && (
          <div className="space-y-1.5">
            <label htmlFor={`${idPrefix}-status`} className="block text-[12px] text-[var(--text-secondary)]">
              Recruitment Status
            </label>
            <select
              id={`${idPrefix}-status`}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusOption);
                setPage(1);
              }}
              className={controlClass}
            >
              <option value="active">Active only</option>
              <option value="all">Active + Closed</option>
              <option value="closed">Closed / Archived only</option>
            </select>
          </div>
        )}
      </details>

      <fieldset className="border-t border-[var(--border)] pt-3 space-y-2">
        <legend className="text-[13px] font-semibold text-[var(--text)]">IT Relevance</legend>
        <div className="space-y-1.5">
          {RELEVANCE_OPTIONS.map((opt) => (
            <label
              key={opt.label}
              className="flex items-center gap-2.5 text-[13px] text-[var(--text-secondary)] cursor-pointer py-0.5"
            >
              <input
                type="radio"
                name={`${idPrefix}-relevance`}
                value={opt.value}
                checked={relevance === opt.value}
                onChange={(e) => {
                  setRelevance(e.target.value);
                  setPage(1);
                }}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  );

  return (
    <section className="space-y-6">
      <div className="border-b border-[var(--border)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-[30px] sm:text-[34px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--text)]">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[15px] text-[var(--text-secondary)]">{subtitle}</p>
          )}
        </div>
        <span className="hidden lg:inline-block font-mono text-[12px] text-[var(--text-muted)] shrink-0">
          Press / to search
        </span>
      </div>

      {/* Mobile Search + Filter Drawer Trigger */}
      <div className="lg:hidden flex items-center gap-2.5">
        <label htmlFor="mobile-dir-search" className="sr-only">
          Search recruitment opportunities
        </label>
        <input
          id="mobile-dir-search"
          type="search"
          value={query}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search designation, org, skill…"
          className="flex-1 min-w-0 h-11 border border-[var(--border)] rounded-[10px] px-3.5 text-[15px] bg-[var(--card)] text-[var(--text)]"
        />
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          aria-expanded={mobileFiltersOpen}
          aria-controls="mobile-filter-sheet"
          className="h-11 px-4 border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] text-[var(--text)] text-[14px] font-medium rounded-[10px] shrink-0 cursor-pointer"
        >
          Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ""}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[245px_minmax(0,1fr)] gap-7 items-start">
        <aside className="hidden lg:block bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[15px] font-semibold text-[var(--text)]">Filters</h2>
            {activeFilters.length > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[13px] text-[var(--accent-link)] hover:underline font-medium cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
          <search>{renderFilterControls("desk")}</search>
        </aside>

        <div className="space-y-4 min-w-0">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <span className="text-[var(--text-secondary)] tabular-nums" aria-live="polite">
              Showing <strong className="text-[var(--text)] font-semibold">{paginated.length}</strong> of{" "}
              <strong className="text-[var(--text)] font-semibold">{filtered.length}</strong> vacancies
            </span>

            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="sort-select" className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span>Sort:</span>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as SortOption);
                    setPage(1);
                  }}
                  className="border border-[var(--border)] rounded-[8px] px-2.5 py-1.5 bg-[var(--bg)] text-[var(--text)] text-[13px]"
                >
                  <option value="added">Recently added</option>
                  <option value="updated">Recently updated</option>
                  <option value="deadline">Closing soon</option>
                  <option value="organization">Organization (A–Z)</option>
                  <option value="title">Job title (A–Z)</option>
                  <option value="salary">Salary (High–Low)</option>
                </select>
              </label>

              <div className="inline-flex border border-[var(--border)] rounded-[8px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  className={`px-3 py-1.5 text-[13px] font-medium cursor-pointer transition-colors ${
                    viewMode === "list"
                      ? "bg-[var(--elevated)] text-[var(--text)]"
                      : "bg-[var(--card)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                  }`}
                >
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-pressed={viewMode === "table"}
                  className={`px-3 py-1.5 text-[13px] font-medium border-s border-[var(--border)] cursor-pointer transition-colors ${
                    viewMode === "table"
                      ? "bg-[var(--elevated)] text-[var(--text)]"
                      : "bg-[var(--card)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                  }`}
                >
                  Table
                </button>
              </div>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.clear}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--card)] border border-[var(--border)] rounded-[8px] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <span>{f.label}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="text-[var(--accent-link)] hover:underline font-medium ms-1 cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}

          {paginated.length === 0 ? (
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-10 text-center space-y-3">
              <p className="font-heading text-[18px] font-semibold text-[var(--text)]">
                No matching vacancies found
              </p>
              <p className="text-[14px] text-[var(--text-secondary)]">
                Try adjusting or clearing your active filters to see available opportunities.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                {activeFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-semibold rounded-[8px] cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                )}
                <Link
                  href="/jobs"
                  className="px-4 py-2.5 border border-[var(--border)] hover:bg-[var(--elevated)] text-[var(--text)] text-[14px] font-medium rounded-[8px]"
                >
                  Browse All Active Jobs
                </Link>
                <Link
                  href="/sources"
                  className="px-4 py-2.5 border border-[var(--border)] hover:bg-[var(--elevated)] text-[var(--text-secondary)] text-[14px] font-medium rounded-[8px]"
                >
                  Check Source Health
                </Link>
              </div>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-4">
              {paginated.map((vac) => (
                <RecruitmentListing key={vac.vacancy_id} vacancy={vac} />
              ))}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby={captionId}
              className="gov-table-wrapper"
            >
              <table className="gov-table">
                <caption id={captionId} className="sr-only">
                  {title}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Post &amp; Organization</th>
                    <th scope="col">Category</th>
                    <th scope="col">Qualification</th>
                    <th scope="col">Salary</th>
                    <th scope="col">Last Date</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((v) => {
                    const closingSoon = isClosingSoonClient(v, 7);
                    return (
                      <tr key={v.vacancy_id}>
                        <th scope="row" className="sm:min-w-[240px]">
                          <Link
                            href={`/job/${v.vacancy_id}`}
                            className="font-heading text-[15px] text-[var(--text)] hover:underline font-semibold block leading-snug break-words"
                          >
                            {formatPostTitle(v.post_name)}
                          </Link>
                          <span className="text-[13px] font-normal text-[var(--text-secondary)] block mt-0.5">
                            {v.organization} · {v.job_location || v.state || "All India"}
                          </span>
                        </th>
                        <td data-label="Category" className="text-[13px] whitespace-nowrap text-[var(--text)]">
                          <span className="block">{v.employment_type}</span>
                          <span className="font-mono text-[12px] text-[var(--text-muted)]">
                            IT: {v.it_relevance} · {formatVerificationLabel(v)}
                          </span>
                        </td>
                        <td data-label="Qualification" className="text-[13px] text-[var(--text-secondary)] max-w-[190px]">
                          {v.qualification.length > 0 ? v.qualification.join(", ") : "See notice"}
                        </td>
                        <td data-label="Salary" className="text-[13px] text-[var(--text)] tabular-nums whitespace-nowrap">
                          {v.salary_min || v.salary_description ? formatSalary(v) : "See notice"}
                        </td>
                        <td
                          data-label="Last Date"
                          className={`font-mono text-[13px] tabular-nums whitespace-nowrap ${
                            closingSoon ? "text-[var(--warning)] font-medium" : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {v.application_end_date ? formatDateIN(v.application_end_date) : "See PDF"}
                        </td>
                        <td data-label="Actions" className="text-[13px] whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/job/${v.vacancy_id}`}
                              className="px-3 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] rounded-[6px] font-semibold"
                            >
                              Details
                            </Link>
                            <a
                              href={v.official_notification_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 border border-[var(--border)] hover:bg-[var(--elevated)] text-[var(--text)] rounded-[6px] font-medium"
                            >
                              PDF ↗
                            </a>
                            <SaveJobButton vacancyId={v.vacancy_id} compact />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between border-t border-[var(--border)] pt-4 text-[14px]"
            >
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] rounded-[8px] disabled:opacity-40 cursor-pointer"
              >
                ← Previous
              </button>
              <span className="font-mono text-[13px] text-[var(--text-secondary)] tabular-nums">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] rounded-[8px] disabled:opacity-40 cursor-pointer"
              >
                Next →
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Drawer */}
      <dialog
        ref={filterDialogRef}
        id="mobile-filter-sheet"
        aria-labelledby="mobile-filter-title"
        onClose={() => setMobileFiltersOpen(false)}
        onClick={(e) => {
          if (filterSheetRef.current && !filterSheetRef.current.contains(e.target as Node)) {
            setMobileFiltersOpen(false);
          }
        }}
        className="app-dialog"
      >
        <div ref={filterSheetRef} className="dialog-bottom-sheet p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h2 id="mobile-filter-title" className="font-heading text-[18px] font-semibold text-[var(--text)]">
              Filter Opportunities
            </h2>
            <button
              type="button"
              autoFocus
              onClick={() => setMobileFiltersOpen(false)}
              className="px-3 py-1.5 border border-[var(--border)] rounded-[8px] text-[13px] font-medium text-[var(--text)] cursor-pointer"
            >
              Done
            </button>
          </div>

          <search>{renderFilterControls("mob")}</search>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2.5 border border-[var(--border)] rounded-[8px] text-[14px] font-medium text-[var(--text-secondary)] cursor-pointer"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="flex-1 px-4 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] rounded-[8px] text-[14px] font-semibold cursor-pointer"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
