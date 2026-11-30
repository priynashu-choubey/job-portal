import { HomeDashboard } from "@/components/HomeDashboard";
import {
  getActiveVacancies,
  getNotifications,
  getSources,
  isClosingSoon,
} from "@/lib/data";

export default function HomePage() {
  const active = getActiveVacancies();
  const notifications = getNotifications();
  const sources = getSources();
  const closingSoonCount = active.filter((v) => isClosingSoon(v, 7)).length;

  const timestamps = [
    ...active.map((v) => v.last_updated_at),
    ...sources.map((s) => s.last_checked_at),
  ].filter((t): t is string => Boolean(t));
  const lastUpdatedAt = timestamps.length > 0 ? timestamps.sort((a, b) => b.localeCompare(a))[0] : null;

  return (
    <HomeDashboard
      vacancies={active}
      notifications={notifications}
      sources={sources}
      closingSoonCount={closingSoonCount}
      lastUpdatedAt={lastUpdatedAt}
    />
  );
}
