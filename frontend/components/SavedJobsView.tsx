"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSavedVacancies } from "@/lib/saved";
import type { Vacancy } from "@/lib/types";
import { RecruitmentListing } from "./RecruitmentListing";

export function SavedJobsView({ allVacancies }: { allVacancies: Vacancy[] }) {
  const { savedIds, clearSaved, retainValid } = useSavedVacancies();
  const [confirmClear, setConfirmClear] = useState(false);

  const validIdSet = useMemo(() => new Set(allVacancies.map((v) => v.vacancy_id)), [allVacancies]);
  const savedList = useMemo(
    () => allVacancies.filter((v) => savedIds.includes(v.vacancy_id)),
    [allVacancies, savedIds]
  );
  const missingCount = savedIds.filter((id) => !validIdSet.has(id)).length;

  if (savedIds.length === 0) {
    return (
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-10 text-center space-y-3">
        <p className="font-heading text-[18px] font-semibold text-[var(--text)]">
          No saved vacancies yet
        </p>
        <p className="text-[14px] text-[var(--text-secondary)] max-w-md mx-auto">
          Bookmark any recruitment notice with Save Job to keep official PDFs and deadlines handy in
          your browser.
        </p>
        <Link
          href="/jobs"
          className="inline-block px-4 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-semibold rounded-[8px] transition-colors"
        >
          Browse All Jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <span className="text-[var(--text-secondary)] tabular-nums">
          Showing <strong className="text-[var(--text)]">{savedList.length}</strong> saved{" "}
          {savedList.length === 1 ? "vacancy" : "vacancies"}
        </span>

        <div className="flex flex-wrap items-center gap-2.5">
          {missingCount > 0 && (
            <button
              type="button"
              onClick={() => retainValid(validIdSet)}
              className="px-3 py-1.5 border border-[var(--border)] rounded-[8px] text-[var(--warning)] hover:bg-[var(--elevated)] cursor-pointer"
            >
              Remove {missingCount} unavailable
            </button>
          )}
          {confirmClear ? (
            <>
              <button
                type="button"
                onClick={() => {
                  clearSaved();
                  setConfirmClear(false);
                }}
                className="px-3 py-1.5 bg-[var(--error)] text-[#0c0d0e] font-semibold rounded-[8px] cursor-pointer"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 border border-[var(--border)] rounded-[8px] text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3 py-1.5 border border-[var(--border)] hover:bg-[var(--elevated)] rounded-[8px] text-[var(--text-secondary)] cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {savedList.length === 0 ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-8 text-center space-y-2 text-[14px] text-[var(--text-secondary)]">
          <p>Saved items are no longer present in the current index after reprocessing.</p>
        </div>
      ) : (
        savedList.map((v) => <RecruitmentListing key={v.vacancy_id} vacancy={v} />)
      )}
    </div>
  );
}
