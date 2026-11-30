import type { Vacancy } from "@/lib/types";
import { RecruitmentListing } from "./RecruitmentListing";

export function VacancyCard({ vacancy }: { vacancy: Vacancy }) {
  return <RecruitmentListing vacancy={vacancy} variant="card" />;
}
