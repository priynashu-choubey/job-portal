import { formatTimestampIN } from "@/lib/format";
import { getSources } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Monitored Official Sources & Crawl Health",
  description:
    "Live crawl health and official portal registry across all monitored Indian government recruitment websites.",
  path: "/sources/",
});

function healthStyles(status?: string): { dot: string; text: string; label: string } {
  if (status === "healthy") {
    return { dot: "bg-[#23734D]", text: "text-[#23734D]", label: "Healthy" };
  }
  if (status === "degraded") {
    return { dot: "bg-[#9A681B]", text: "text-[#9A681B]", label: "Degraded" };
  }
  if (status === "failed") {
    return { dot: "bg-[#B13C3C]", text: "text-[#B13C3C]", label: "Failed" };
  }
  return { dot: "bg-[#596575]", text: "text-[#596575]", label: "Unknown" };
}

export default function SourcesPage() {
  const sources = getSources();
  const healthy = sources.filter((s) => s.health_status === "healthy").length;
  const degraded = sources.filter((s) => s.health_status === "degraded").length;
  const failed = sources.filter((s) => s.health_status === "failed").length;

  return (
    <section className="space-y-6">
      <div className="border-b border-[#DDE1E5] pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-heading text-[27px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#17212B]">
            Monitored Official Sources
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[#596575] tabular-nums">
            Live crawl status across all {sources.length} official portals. Restricted or failed
            sources remain visible for verification transparency.
          </p>
        </div>

        <dl className="flex flex-wrap items-center gap-4 text-[12px] font-heading tabular-nums bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm px-3.5 py-2 shrink-0">
          <div>
            <dt className="inline text-[#23734D] font-medium">Healthy: </dt>
            <dd className="inline font-semibold text-[#17212B]">{healthy}</dd>
          </div>
          <div>
            <dt className="inline text-[#9A681B] font-medium">Degraded: </dt>
            <dd className="inline font-semibold text-[#17212B]">{degraded}</dd>
          </div>
          <div>
            <dt className="inline text-[#B13C3C] font-medium">Failed: </dt>
            <dd className="inline font-semibold text-[#17212B]">{failed}</dd>
          </div>
        </dl>
      </div>

      <div tabIndex={0} role="region" aria-labelledby="sources-table-cap" className="gov-table-wrapper">
        <table className="gov-table">
          <caption id="sources-table-cap" className="sr-only">
            Monitored Official Sources
          </caption>
          <thead>
            <tr>
              <th scope="col">Organization</th>
              <th scope="col">Category</th>
              <th scope="col">State</th>
              <th scope="col">Priority</th>
              <th scope="col">Health</th>
              <th scope="col">Last Checked</th>
              <th scope="col">Official Page</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => {
              const hs = healthStyles(s.health_status);
              return (
                <tr key={s.source_id}>
                  <th scope="row" className="sm:min-w-[230px]">
                    <span className="font-heading text-[#17212B] font-semibold block break-words">
                      {s.organization_name}
                    </span>
                    {s.error_message && (
                      <span className="text-[12px] font-normal text-[#B13C3C] block mt-0.5 break-words">
                        {s.error_message}
                      </span>
                    )}
                  </th>
                  <td data-label="Category" className="text-[12px] text-[#596575] whitespace-nowrap">
                    {s.organization_category}
                  </td>
                  <td data-label="State" className="text-[12px] text-[#596575] whitespace-nowrap">
                    {s.state}
                  </td>
                  <td
                    data-label="Priority"
                    className="text-[12px] font-heading tabular-nums text-[#17212B] whitespace-nowrap"
                  >
                    {s.monitoring_priority}
                  </td>
                  <td data-label="Health" className="whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 font-heading text-[12px] font-medium ${hs.text}`}>
                      <span className={`h-2 w-2 rounded-full ${hs.dot}`} aria-hidden="true" />
                      {hs.label}
                    </span>
                  </td>
                  <td
                    data-label="Last Checked"
                    className="text-[12px] tabular-nums text-[#596575] whitespace-nowrap"
                  >
                    {formatTimestampIN(s.last_checked_at)}
                  </td>
                  <td data-label="Official Page" className="text-[12px] whitespace-nowrap">
                    <a
                      href={s.recruitment_page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#174A7E] hover:underline font-heading font-semibold"
                    >
                      Visit ↗
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
