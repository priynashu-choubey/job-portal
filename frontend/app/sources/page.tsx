import { formatTimestampIN } from "@/lib/format";
import { getSources } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Monitored Official Sources & Crawl Health",
  description:
    "Live crawl health and official portal registry across all monitored Indian government recruitment websites.",
  path: "/sources/",
});

function healthStyle(status?: string): { text: string; label: string } {
  if (status === "healthy") return { text: "text-[var(--success)]", label: "Healthy" };
  if (status === "degraded") return { text: "text-[var(--warning)]", label: "Degraded" };
  if (status === "failed") return { text: "text-[var(--error)]", label: "Failed" };
  return { text: "text-[var(--text-muted)]", label: "Unknown" };
}

export default function SourcesPage() {
  const sources = getSources();
  const healthy = sources.filter((s) => s.health_status === "healthy").length;
  const degraded = sources.filter((s) => s.health_status === "degraded").length;
  const failed = sources.filter((s) => s.health_status === "failed").length;

  return (
    <section className="space-y-6">
      <div className="border-b border-[var(--border)] pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-heading text-[30px] sm:text-[34px] font-semibold tracking-[-0.02em] text-[var(--text)]">
            Monitored Official Sources
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] tabular-nums">
            Live crawl health across all {sources.length} configured official recruitment portals.
          </p>
        </div>

        <div className="flex flex-wrap gap-4 text-[13px] font-mono tabular-nums bg-[var(--card)] border border-[var(--border)] rounded-[10px] px-4 py-2.5 shrink-0">
          <span className="text-[var(--success)]">Healthy: {healthy}</span>
          <span className="text-[var(--warning)]">Degraded: {degraded}</span>
          <span className="text-[var(--error)]">Failed: {failed}</span>
        </div>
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
              const hs = healthStyle(s.health_status);
              return (
                <tr key={s.source_id}>
                  <th scope="row" className="sm:min-w-[230px]">
                    <span className="font-heading text-[var(--text)] font-semibold block break-words">
                      {s.organization_name}
                    </span>
                    {s.error_message && (
                      <span className="text-[12px] font-normal text-[var(--error)] block mt-0.5 break-words">
                        {s.error_message}
                      </span>
                    )}
                  </th>
                  <td data-label="Category" className="text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                    {s.organization_category}
                  </td>
                  <td data-label="State" className="text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                    {s.state}
                  </td>
                  <td data-label="Priority" className="font-mono text-[12px] tabular-nums text-[var(--text)] whitespace-nowrap">
                    {s.monitoring_priority}
                  </td>
                  <td data-label="Health" className="whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${hs.text}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      {hs.label}
                    </span>
                  </td>
                  <td data-label="Last Checked" className="font-mono text-[12px] tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                    {formatTimestampIN(s.last_checked_at)}
                  </td>
                  <td data-label="Official Page" className="text-[13px] whitespace-nowrap">
                    <a
                      href={s.recruitment_page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--accent-link)] hover:underline font-medium"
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
