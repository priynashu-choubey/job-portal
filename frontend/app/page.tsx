import { HomeDashboard } from "@/components/HomeDashboard";
import {
  getActiveVacancies,
  getCrawlState,
  getNotifications,
  getSources,
  getUpdates,
  isClosingSoon,
} from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "GovIT Jobs India — Government CS & IT Recruitment Directory",
  description:
    "Discover verified Computer Science, IT, and engineering recruitment from Central ministries, PSUs, IITs/NITs, C-DAC, BEL, and Madhya Pradesh portals.",
  path: "/",
});

export default function HomePage() {
  const active = getActiveVacancies();
  const notifications = getNotifications();
  const sources = getSources();
  const updates = getUpdates();
  const crawlState = getCrawlState();
  const closingSoonCount = active.filter((v) => isClosingSoon(v, 7)).length;

  const timestamps = [
    crawlState?.last_run_at,
    ...active.map((v) => v.last_updated_at),
    ...sources.map((s) => s.last_checked_at),
  ].filter((t): t is string => Boolean(t));
  const lastUpdatedAt = timestamps.length > 0 ? timestamps.sort((a, b) => b.localeCompare(a))[0] : null;

  return (
    <HomeDashboard
      vacancies={active}
      notifications={notifications}
      sources={sources}
      updates={updates}
      closingSoonCount={closingSoonCount}
      lastUpdatedAt={lastUpdatedAt}
    />
  );
}
