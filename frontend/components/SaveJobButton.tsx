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
        compact ? "px-2.5 py-1.5 text-[12px]" : "px-3.5 py-2 text-[13px]"
      } rounded-sm border font-heading font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
        saved
          ? "border-[#174A7E] bg-[#EEF3F8] text-[#174A7E] hover:bg-[#E1EAF3]"
          : "border-[#DDE1E5] bg-[#FFFFFF] text-[#17212B] hover:border-[#174A7E] hover:text-[#174A7E]"
      }`}
    >
      {saved ? "Saved" : "Save"}
    </button>
  );
}
