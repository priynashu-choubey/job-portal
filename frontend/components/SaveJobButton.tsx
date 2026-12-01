"use client";

import { useSavedVacancies } from "@/lib/saved";

export function SaveJobButton({
  vacancyId,
  compact = false,
}: {
  vacancyId: string;
  compact?: boolean;
}) {
  const { isSaved, toggleSave } = useSavedVacancies();
  const saved = isSaved(vacancyId);

  return (
    <button
      type="button"
      onClick={() => toggleSave(vacancyId)}
      aria-pressed={saved}
      className={`${
        compact ? "px-3 py-2 text-[13px]" : "px-4 py-2.5 text-[14px]"
      } rounded-[8px] border font-medium transition-colors motion-reduce:transition-none cursor-pointer inline-flex items-center justify-center gap-1.5 ${
        saved
          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)] hover:bg-[var(--elevated)]"
          : "border-[var(--border)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--elevated)] hover:text-[var(--text)]"
      }`}
    >
      <span aria-hidden="true">{saved ? "★" : "☆"}</span>
      <span>{saved ? "Saved" : "Save Job"}</span>
    </button>
  );
}
