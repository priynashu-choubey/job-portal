import { NoticesFilterList } from "@/components/NoticesFilterList";
import { getNotifications } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Official Notices, Corrigenda & Advisories",
  description:
    "All raw recruitment PDFs, corrigenda, and exam notices indexed across monitored Indian government portals.",
  path: "/notices/",
});

export default function NoticesPage() {
  const notifications = getNotifications();

  return (
    <section className="space-y-6">
      <div className="border-b border-[var(--border)] pb-5 space-y-1">
        <h1 className="font-heading text-[30px] sm:text-[34px] font-semibold tracking-[-0.02em] text-[var(--text)]">
          Official Notices &amp; Corrigenda
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)] tabular-nums">
          All {notifications.length} discovered documents across monitored recruitment portals.
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-10 text-center text-[14px] text-[var(--text-secondary)]">
          No notifications discovered yet.
        </div>
      ) : (
        <NoticesFilterList notifications={notifications} />
      )}
    </section>
  );
}
