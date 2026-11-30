"use client";

import Link from "next/link";
import { useSavedVacancies } from "@/lib/saved";
import type { Vacancy } from "@/lib/types";
import { RecruitmentListing } from "./RecruitmentListing";

export function SavedJobsView({ allVacancies }: { allVacancies: Vacancy[] }) {
  const { savedIds } = useSavedVacancies();
  const savedList = allVacancies.filter((v) => savedIds.includes(v.vacancy_id));

  if (savedList.length === 0) {
    return (
      <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-10 text-center space-y-3">
        <p className="font-heading text-[16px] font-semibold text-[#17212B]">
          No saved recruitment records yet
        </p>
        <p className="text-[13px] text-[#596575] max-w-md mx-auto">
          Use the Save action on any recruitment record to bookmark official notification links and
          deadlines in your browser&apos;s local storage.
        </p>
        <Link
          href="/jobs"
          className="inline-block px-4 py-2 bg-[#174A7E] text-white text-[13px] font-heading font-semibold rounded-sm hover:bg-[#10375E] transition-colors"
        >
          Browse Recruitment Directory →
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm divide-y divide-[#DDE1E5]">
      {savedList.map((v) => (
        <RecruitmentListing key={v.vacancy_id} vacancy={v} />
      ))}
    </div>
  );
}
