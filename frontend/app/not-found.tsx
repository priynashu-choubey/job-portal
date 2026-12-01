import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-[12px] p-8 sm:p-10 max-w-2xl mx-auto text-center space-y-4">
      <p className="font-mono text-[13px] text-[var(--text-muted)]">404 · Not Found</p>
      <h1 className="font-heading text-[26px] font-semibold text-[var(--text)]">
        Recruitment record not found
      </h1>
      <p className="text-[15px] text-[var(--text-secondary)]">
        This URL does not match an indexed vacancy or page. Search active notifications below.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2 text-[14px] font-medium">
        <Link
          href="/"
          className="px-4 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold rounded-[8px] transition-colors"
        >
          Return Home
        </Link>
        <Link
          href="/jobs"
          className="px-4 py-2.5 border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] text-[var(--text)] rounded-[8px] transition-colors"
        >
          Browse All Jobs
        </Link>
      </div>
    </div>
  );
}
