import fs from "node:fs";
import path from "node:path";
import type { NotificationRecord, SourceRecord, Vacancy } from "./types";

const ROOT_DIR = path.resolve(process.cwd(), "..");

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getAllVacancies(): Vacancy[] {
  return readJsonArray<Vacancy>(path.join(ROOT_DIR, "data", "vacancies.json"));
}

export function isVacancyArchived(v: Vacancy): boolean {
  if (v.verification_status === "Expired" || v.verification_status === "Cancelled") {
    return true;
  }
  if (v.application_status === "closed" || v.application_status === "cancelled") {
    return true;
  }
  if (v.application_end_date) {
    const end = new Date(v.application_end_date);
    if (!Number.isNaN(end.getTime())) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return end < today;
    }
  }
  return false;
}

export function getActiveVacancies(): Vacancy[] {
  return getAllVacancies().filter((v) => !isVacancyArchived(v));
}

export function getArchivedVacancies(): Vacancy[] {
  return getAllVacancies().filter((v) => isVacancyArchived(v));
}

export function getVacancyById(id: string): Vacancy | undefined {
  return getAllVacancies().find((v) => v.vacancy_id === id);
}

export function isClosingSoon(v: Vacancy, days = 7): boolean {
  if (!v.application_end_date || isVacancyArchived(v)) return false;
  const end = new Date(v.application_end_date);
  if (Number.isNaN(end.getTime())) return false;
  const now = new Date();
  const diffDays = (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

export function getSources(): SourceRecord[] {
  const runtime = readJsonArray<SourceRecord>(path.join(ROOT_DIR, "data", "sources.json"));
  if (runtime.length > 0) return runtime;
  try {
    const cfgPath = path.join(ROOT_DIR, "config", "sources.json");
    if (!fs.existsSync(cfgPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
    return Array.isArray(parsed?.sources) ? parsed.sources : [];
  } catch {
    return [];
  }
}

export function getNotifications(): NotificationRecord[] {
  return readJsonArray<NotificationRecord>(path.join(ROOT_DIR, "data", "notifications.json"));
}
