import { formatTimestampIN } from "@/lib/format";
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
      <div className="border-b border-[#DDE1E5] pb-5 space-y-1">
        <h1 className="font-heading text-[27px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]">
          Official Notices, Corrigenda &amp; Advisories
        </h1>
        <p className="text-[14px] sm:text-[15px] text-[#596575] tabular-nums">
          All {notifications.length} raw recruitment PDFs, corrigenda, and exam notices indexed
          from monitored government portals.
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-10 text-center text-[14px] text-[#596575]">
          No notifications indexed yet.
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-labelledby="notices-cap" className="gov-table-wrapper">
          <table className="gov-table">
            <caption id="notices-cap" className="sr-only">
              Official Notices and Corrigenda
            </caption>
            <thead>
              <tr>
                <th scope="col">Notice Title &amp; Organization</th>
                <th scope="col">Verification Status</th>
                <th scope="col">Discovered</th>
                <th scope="col">Official PDF</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((n) => (
                <tr key={n.notification_id}>
                  <th scope="row" className="sm:min-w-[260px]">
                    <a
                      href={n.official_notification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-heading text-[#174A7E] hover:underline font-semibold block leading-snug break-words"
                    >
                      {n.title}
                    </a>
                    <span className="text-[12px] font-normal text-[#596575] block mt-0.5">
                      {n.organization}
                    </span>
                  </th>
                  <td data-label="Status" className="text-[12px] text-[#596575] whitespace-nowrap">
                    {n.verification_status}
                  </td>
                  <td
                    data-label="Discovered"
                    className="text-[12px] text-[#596575] tabular-nums whitespace-nowrap"
                  >
                    {formatTimestampIN(n.first_discovered_at)}
                  </td>
                  <td data-label="Official PDF" className="text-[12px] whitespace-nowrap">
                    <a
                      href={n.official_notification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block px-2.5 py-1 border border-[#DDE1E5] bg-[#FFFFFF] text-[#174A7E] hover:border-[#174A7E] font-heading font-semibold rounded-sm"
                    >
                      Open PDF ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
