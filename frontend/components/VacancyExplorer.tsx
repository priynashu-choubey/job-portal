"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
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

export function VacancyExplorer({
  vacancies,
  title,
  subtitle,
  initialState = "",
  initialEmployment = "",
  enableStatusFilter = false,
  defaultStatus = "all",
}: VacancyExplorerProps) {
  const captionId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [hydrated, setHydrated] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [qualification, setQualification] = useState("");
  const [employment, setEmployment] = useState(initialEmployment);
  const [organization, setOrganization] = useState("");
  const [stateFilter, setStateFilter] = useState(initialState);
  const [relevance, setRelevance] = useState("");
  const [category, setCategory] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineOption>("");
  const [statusFilter, setStatusFilter] = useState<StatusOption>(defaultStatus);
  const [sortBy, setSortBy] = useState<SortOption>("added");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const qual = params.get("qual");
    const emp = params.get("type");
    const org = params.get("org");
    const st = params.get("state");
    const rel = params.get("rel");
    const cat = params.get("cat");
    const dl = params.get("deadline");
    const status = params.get("status");
    const sort = params.get("sort");
    const view = params.get("view");
    const p = Number(params.get("page"));

    if (q) setQuery(q);
    if (qual) setQualification(qual);
    if (emp && !initialEmployment) setEmployment(emp);
    if (org) setOrganization(org);
    if (st && !initialState) setStateFilter(st);
    if (rel === "HIGH" || rel === "MEDIUM" || rel === "LOW") setRelevance(rel);
    if (cat) setCategory(cat);
    if (dl === "7d" || dl === "30d" || dl === "specified") setDeadlineFilter(dl);
    if (enableStatusFilter && (status === "active" || status === "all" || status === "closed")) {
      setStatusFilter(status);
    }
    if (sort === "latest") setSortBy("added");
    else if (
      sort === "added" ||
      sort === "updated" ||
      sort === "deadline" ||
      sort === "organization" ||
      sort === "title" ||
      sort === "salary"
    ) {
      setSortBy(sort);
    }
    if (view === "table") setViewMode("table");
    else if (view === "list" || view === "cards") setViewMode("list");
    if (Number.isInteger(p) && p > 0) setPage(p);
    setHydrated(true);
  }, [initialState, initialEmployment, enableStatusFilter]);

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

  return (
    <section className="space-y-6">
      <div className="border-b border-[#DDE1E5] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-[27px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]">
            {title}
          </h1>
          {subtitle && <p className="text-[14px] sm:text-[15px] text-[#596575]">{subtitle}</p>}
        </div>
        <span className="font-heading text-[12px] text-[#596575] tabular-nums shrink-0">
          Shortcut: press <kbd className="px-1.5 py-0.5 bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm text-[#17212B]">/</kbd> to focus search
        </span>
      </div>

      {/* Compact mobile search + filter drawer toggle */}
      <div className="lg:hidden flex items-center gap-2">
        <label htmlFor="mobile-vac-search" className="sr-only">
          Search vacancies
        </label>
        <input
          id="mobile-vac-search"
          type="search"
          value={query}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search title, org, skill, location…"
          className="flex-1 min-w-0 border border-[#DDE1E5] rounded-sm px-3 py-2 text-[14px] bg-[#FFFFFF] text-[#17212B]"
        />
        <button
          type="button"
          aria-expanded={mobileFiltersOpen}
          aria-controls="directory-filter-panel"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          className="px-3.5 py-2 border border-[#DDE1E5] bg-[#FFFFFF] text-[#17212B] font-heading text-[13px] font-semibold rounded-sm shrink-0 hover:border-[#174A7E]"
        >
          Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ""}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside
          id="directory-filter-panel"
          className={`lg:col-span-3 bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-4 ${
            mobileFiltersOpen ? "block" : "hidden lg:block"
          }`}
        >
          <search>
            <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#DDE1E5] pb-2.5">
                <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
                  Filters
                </h2>
                {activeFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="font-heading text-[12px] text-[#174A7E] hover:underline font-medium cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="vac-search" className="block font-heading text-[12px] font-medium text-[#17212B]">
                  Keyword
                </label>
                <input
                  ref={searchInputRef}
                  id="vac-search"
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
                  placeholder="Title, org, skill, location…"
                  className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="vac-qual" className="block font-heading text-[12px] font-medium text-[#17212B]">
                  Educational Qualification
                </label>
                <input
                  id="vac-qual"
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
                  className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                />
                <div className="flex flex-wrap gap-1 pt-0.5">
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
                        className={`px-2 py-0.5 text-[11px] font-heading font-medium rounded-sm border cursor-pointer transition-colors ${
                          active
                            ? "bg-[#174A7E] text-white border-[#174A7E]"
                            : "bg-[#F7F7F5] text-[#17212B] border-[#DDE1E5] hover:border-[#174A7E]"
                        }`}
                      >
                        {q}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="vac-emp" className="block font-heading text-[12px] font-medium text-[#17212B]">
                  Recruitment Type
                </label>
                <select
                  id="vac-emp"
                  value={employment}
                  onChange={(e) => {
                    setEmployment(e.target.value);
                    setPage(1);
                  }}
                  className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                >
                  <option value="">All types</option>
                  {options.employmentTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="vac-org" className="block font-heading text-[12px] font-medium text-[#17212B]">
                  Organization
                </label>
                <select
                  id="vac-org"
                  value={organization}
                  onChange={(e) => {
                    setOrganization(e.target.value);
                    setPage(1);
                  }}
                  className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                >
                  <option value="">All organizations</option>
                  {options.organizations.map((org) => (
                    <option key={org} value={org}>{org}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="vac-cat" className="block font-heading text-[12px] font-medium text-[#17212B]">
                  Recruitment Category
                </label>
                <select
                  id="vac-cat"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                  className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                >
                  <option value="">All categories</option>
                  {options.categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="vac-state" className="block font-heading text-[12px] font-medium text-[#17212B]">
                  State / Location
                </label>
                <select
                  id="vac-state"
                  value={stateFilter}
                  onChange={(e) => {
                    setStateFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                >
                  <option value="">All locations</option>
                  {options.states.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="vac-deadline" className="block font-heading text-[12px] font-medium text-[#17212B]">
                  Application Deadline
                </label>
                <select
                  id="vac-deadline"
                  value={deadlineFilter}
                  onChange={(e) => {
                    setDeadlineFilter(e.target.value as DeadlineOption);
                    setPage(1);
                  }}
                  className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                >
                  <option value="">Any deadline</option>
                  <option value="7d">Closing within 7 days</option>
                  <option value="30d">Closing within 30 days</option>
                  <option value="specified">Deadline specified only</option>
                </select>
              </div>

              {enableStatusFilter && (
                <div className="space-y-1">
                  <label htmlFor="vac-status" className="block font-heading text-[12px] font-medium text-[#17212B]">
                    Recruitment Status
                  </label>
                  <select
                    id="vac-status"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as StatusOption);
                      setPage(1);
                    }}
                    className="w-full border border-[#DDE1E5] rounded-sm px-2.5 py-1.5 text-[13px] bg-[#FFFFFF] text-[#17212B]"
                  >
                    <option value="active">Active only</option>
                    <option value="all">Active + Closed / Archived</option>
                    <option value="closed">Closed / Archived only</option>
                  </select>
                </div>
              )}

              <fieldset className="space-y-1.5 pt-2 border-t border-[#DDE1E5]">
                <legend className="font-heading text-[12px] font-medium text-[#17212B]">
                  Technical Discipline (IT)
                </legend>
                <div className="space-y-1">
                  {RELEVANCE_OPTIONS.map((opt) => (
                    <label
                      key={opt.label}
                      className="flex items-center gap-2 text-[12px] text-[#596575] cursor-pointer py-0.5"
                    >
                      <input
                        type="radio"
                        name="relevance"
                        value={opt.value}
                        checked={relevance === opt.value}
                        onChange={(e) => {
                          setRelevance(e.target.value);
                          setPage(1);
                        }}
                      />
                      <span className="text-[#17212B]">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </form>
          </search>
        </aside>

        <div className="lg:col-span-9 space-y-4 min-w-0">
          <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[12px] font-heading">
            <span className="text-[#596575] tabular-nums" aria-live="polite">
              Showing <strong className="text-[#17212B]">{paginated.length}</strong> of{" "}
              <strong className="text-[#17212B]">{filtered.length}</strong> record
              {filtered.length === 1 ? "" : "s"}
            </span>

            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="sort-select" className="flex items-center gap-1.5 text-[#596575]">
                <span>Sort:</span>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as SortOption);
                    setPage(1);
                  }}
                  className="border border-[#DDE1E5] rounded-sm px-2 py-1 bg-[#FFFFFF] text-[#17212B]"
                >
                  <option value="added">Recently added</option>
                  <option value="updated">Recently updated</option>
                  <option value="deadline">Closing soon</option>
                  <option value="organization">Organization (A–Z)</option>
                  <option value="title">Job title (A–Z)</option>
                  <option value="salary">Salary (High–Low)</option>
                </select>
              </label>

              <div className="inline-flex border border-[#DDE1E5] rounded-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  className={`px-2.5 py-1 cursor-pointer transition-colors ${
                    viewMode === "list"
                      ? "bg-[#174A7E] text-white"
                      : "bg-[#FFFFFF] text-[#596575] hover:bg-[#F0F2F3]"
                  }`}
                >
                  List
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-pressed={viewMode === "table"}
                  className={`px-2.5 py-1 border-s border-[#DDE1E5] cursor-pointer transition-colors ${
                    viewMode === "table"
                      ? "bg-[#174A7E] text-white"
                      : "bg-[#FFFFFF] text-[#596575] hover:bg-[#F0F2F3]"
                  }`}
                >
                  Table
                </button>
              </div>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <div
              aria-label="Active filters"
              className="flex flex-wrap items-center gap-2 text-[12px] font-heading"
            >
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.clear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm text-[#17212B] hover:border-[#174A7E] cursor-pointer"
                >
                  <span>{f.label}</span>
                  <span aria-hidden="true" className="text-[#596575]">×</span>
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#174A7E] hover:underline font-medium ms-1 cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}

          {paginated.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-10 text-center space-y-3">
              <p className="font-heading text-[15px] font-semibold text-[#17212B]">
                No matching recruitment records found
              </p>
              <p className="text-[13px] text-[#596575] max-w-md mx-auto">
                Adjust or clear your active filters to inspect available notifications.
              </p>
              {activeFilters.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 bg-[#174A7E] text-white text-[12px] font-heading font-semibold rounded-sm hover:bg-[#10375E] cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : viewMode === "list" ? (
            <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm divide-y divide-[#DDE1E5]">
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
                    <th scope="col">Type &amp; Status</th>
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
                        <th scope="row" className="sm:min-w-[230px]">
                          <Link
                            href={`/job/${v.vacancy_id}`}
                            className="font-heading text-[#174A7E] hover:underline font-semibold block leading-snug"
                          >
                            {formatPostTitle(v.post_name)}
                          </Link>
                          <span className="text-[12px] font-normal text-[#596575] block mt-0.5">
                            {v.organization} · {v.job_location || v.state || "All India"}
                          </span>
                        </th>
                        <td data-label="Type & Status" className="text-[12px] whitespace-nowrap">
                          <span className="block font-medium text-[#17212B]">{v.employment_type}</span>
                          <span className="text-[#596575]">
                            IT: {v.it_relevance} · {formatVerificationLabel(v)}
                          </span>
                        </td>
                        <td data-label="Qualification" className="text-[12px] text-[#596575] max-w-[190px]">
                          {v.qualification.length > 0 ? v.qualification.join(", ") : "See official notice"}
                        </td>
                        <td data-label="Salary" className="text-[12px] text-[#17212B] tabular-nums whitespace-nowrap">
                          {formatSalary(v)}
                        </td>
                        <td
                          data-label="Last Date"
                          className={`text-[12px] tabular-nums whitespace-nowrap ${
                            closingSoon ? "text-[#9A681B] font-semibold" : "text-[#596575]"
                          }`}
                        >
                          {formatDateIN(v.application_end_date)}
                        </td>
                        <td data-label="Actions" className="text-[12px] whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <a
                              href={v.official_notification_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 bg-[#174A7E] text-white rounded-sm hover:bg-[#10375E] font-heading font-semibold"
                            >
                              PDF ↗
                            </a>
                            <Link
                              href={`/job/${v.vacancy_id}`}
                              className="px-2.5 py-1 border border-[#DDE1E5] bg-[#FFFFFF] text-[#174A7E] rounded-sm hover:border-[#174A7E] font-heading font-medium"
                            >
                              Details
                            </Link>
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
              className="flex items-center justify-between border-t border-[#DDE1E5] pt-4 text-[13px] font-heading"
            >
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-1.5 border border-[#DDE1E5] bg-[#FFFFFF] rounded-sm disabled:opacity-40 hover:border-[#174A7E] cursor-pointer disabled:cursor-default"
              >
                ← Previous
              </button>
              <span className="text-[#596575] tabular-nums">
                Page <strong className="text-[#17212B]">{currentPage}</strong> of{" "}
                <strong className="text-[#17212B]">{totalPages}</strong>
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3.5 py-1.5 border border-[#DDE1E5] bg-[#FFFFFF] rounded-sm disabled:opacity-40 hover:border-[#174A7E] cursor-pointer disabled:cursor-default"
              >
                Next →
              </button>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
