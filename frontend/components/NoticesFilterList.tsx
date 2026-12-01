"use client";

import { useMemo, useState } from "react";
import { formatTimestampIN } from "@/lib/format";
import type { NotificationRecord } from "@/lib/types";

export function NoticesFilterList({
  notifications,
}: {
  notifications: NotificationRecord[];
}) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"relevant" | "all">("relevant");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notifications.filter((n) => {
      if (mode === "relevant" && n.extraction_status === "non_recruitment") {
        return false;
      }
      if (!q) return true;
      return `${n.title} ${n.organization} ${n.verification_status}`
        .toLowerCase()
        .includes(q);
    });
  }, [notifications, query, mode]);

  return (
    <div className="space-y-4">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter notices by title or organization…"
          aria-label="Filter notices"
          className="w-full sm:flex-1 h-10 border border-[var(--border)] rounded-[8px] px-3 text-[14px] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
        />

        <div className="flex items-center gap-2 shrink-0 text-[13px]">
          <button
            type="button"
            aria-pressed={mode === "relevant"}
            onClick={() => setMode("relevant")}
            className={`px-3 py-1.5 rounded-[8px] border font-medium cursor-pointer ${
              mode === "relevant"
                ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text)]"
                : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--elevated)]"
            }`}
          >
            Recruitment Only
          </button>
          <button
            type="button"
            aria-pressed={mode === "all"}
            onClick={() => setMode("all")}
            className={`px-3 py-1.5 rounded-[8px] border font-medium cursor-pointer ${
              mode === "all"
                ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text)]"
                : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--elevated)]"
            }`}
          >
            All ({notifications.length})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-10 text-center text-[14px] text-[var(--text-secondary)]">
          No notices match your filter.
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
                <th scope="col">Status</th>
                <th scope="col">Discovered</th>
                <th scope="col">Official Document</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((n) => (
                <tr key={n.notification_id}>
                  <th scope="row" className="sm:min-w-[260px]">
                    <a
                      href={n.official_notification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-heading text-[15px] text-[var(--text)] hover:underline font-semibold block leading-snug break-words"
                    >
                      {n.title}
                    </a>
                    <span className="text-[13px] font-normal text-[var(--text-secondary)] block mt-0.5">
                      {n.organization}
                    </span>
                  </th>
                  <td data-label="Status" className="text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                    {n.update_type ? `Update (${n.update_type})` : n.verification_status}
                  </td>
                  <td
                    data-label="Discovered"
                    className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums whitespace-nowrap"
                  >
                    {formatTimestampIN(n.first_discovered_at)}
                  </td>
                  <td data-label="Official Document" className="text-[13px] whitespace-nowrap">
                    <a
                      href={n.official_notification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block px-3 py-1.5 border border-[var(--border)] hover:bg-[var(--elevated)] text-[var(--text)] rounded-[6px] font-medium"
                    >
                      {n.document_type === "html" ? "View Page ↗" : "PDF ↗"}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
