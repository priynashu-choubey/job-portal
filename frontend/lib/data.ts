import fs from "node:fs";
import path from "node:path";
import { isArchivedClient, isClosingSoonClient } from "./format";
import type {
  CrawlState,
  NotificationRecord,
  SourceRecord,
  Vacancy,
  VacancyUpdate,
} from "./types";

function resolveRootDir(): string {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, "data"))) return cwd;
  return path.resolve(cwd, "..");
}

const ROOT_DIR = resolveRootDir();

function readJsonArray<T>(filePath: string): T[] {
  if (!fs.existsSync(filePath)) return [];
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  if (!Array.isArray(parsed)) {
    throw new Error(`Expected JSON array in ${filePath}`);
  }
  return parsed as T[];
}

export function getAllVacancies(): Vacancy[] {
  return readJsonArray<Vacancy>(path.join(ROOT_DIR, "data", "vacancies.json"));
}

export function isVacancyArchived(v: Vacancy): boolean {
  return isArchivedClient(v);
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
  return isClosingSoonClient(v, days);
}

export function getSources(): SourceRecord[] {
  const runtime = readJsonArray<SourceRecord>(path.join(ROOT_DIR, "data", "sources.json"));
  if (runtime.length > 0) return runtime;
  const cfgPath = path.join(ROOT_DIR, "config", "sources.json");
  if (!fs.existsSync(cfgPath)) return [];
  const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
  return Array.isArray(parsed?.sources) ? parsed.sources : [];
}

export function getNotifications(): NotificationRecord[] {
  return readJsonArray<NotificationRecord>(path.join(ROOT_DIR, "data", "notifications.json"));
}

export function getUpdates(): VacancyUpdate[] {
  return readJsonArray<VacancyUpdate>(path.join(ROOT_DIR, "data", "updates.json"));
}

export function getCrawlState(): CrawlState | null {
  const filePath = path.join(ROOT_DIR, "data", "crawl_state.json");
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as CrawlState;
}

export function getUpdatesForVacancy(vacancy: Vacancy): VacancyUpdate[] {
  return getUpdates().filter(
    (u) =>
      u.notification_id === vacancy.notification_id ||
      u.related_notification_id === vacancy.notification_id ||
      u.organization === vacancy.organization
  );
}
