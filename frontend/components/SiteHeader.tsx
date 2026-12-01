"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSavedVacancies } from "@/lib/saved";
import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

const PRIMARY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/jobs", label: "All Jobs" },
  { href: "/permanent-jobs", label: "Permanent" },
  { href: "/contractual-jobs", label: "Contractual" },
  { href: "/outsourcing-jobs", label: "Outsourced" },
  { href: "/madhya-pradesh", label: "MP" },
  { href: "/notices", label: "Notices" },
  { href: "/organizations", label: "Organizations" },
  { href: "/sources", label: "Sources" },
];

export function SiteHeader({
  closingSoonCount = 0,
}: {
  closingSoonCount?: number;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { savedIds } = useSavedVacancies();

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : Boolean(pathname?.startsWith(href));

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  return (
    <header className="bg-[var(--nav)] border-b border-[var(--border)] sticky top-0 z-30">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 xl:gap-4 min-w-0">
          <Link
            href="/"
            translate="no"
            className="inline-flex items-center gap-2 min-w-0"
          >
            <BrandMark className="h-6 w-6 sm:h-7 sm:w-7" />
            <span className="font-heading text-[14px] sm:text-[16px] font-bold tracking-tight text-[var(--text)] whitespace-nowrap">
              <span className="text-[var(--accent-link)]">GovIT</span> Jobs{" "}
              <span className="hidden min-[360px]:inline">India</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden xl:block shrink-0">
            <ul className="flex items-center gap-0.5">
              {PRIMARY_LINKS.map((item) => {
                const active = isRouteActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className="nav-link"
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/saved"
            aria-current={isRouteActive("/saved") ? "page" : undefined}
            className={`inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-[8px] border text-[12px] sm:text-[13px] font-medium transition-colors tabular-nums whitespace-nowrap ${
              isRouteActive("/saved")
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]"
                : "border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] text-[var(--text)]"
            }`}
          >
            <span>Saved</span>
            <span className="hidden sm:inline">Jobs</span>
            <span
              className={`font-mono text-[11px] sm:text-[12px] ${
                savedIds.length > 0
                  ? "text-[var(--accent-link)] font-semibold"
                  : "text-[var(--text-muted)]"
              }`}
            >
              ({savedIds.length})
            </span>
          </Link>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            aria-label="Open navigation menu"
            className="xl:hidden px-2 sm:px-3 py-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] text-[12px] sm:text-[13px] font-medium text-[var(--text)] cursor-pointer shrink-0"
          >
            Menu
          </button>
        </div>
      </div>

      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Site navigation"
        onClose={() => setDrawerOpen(false)}
        onClick={(e) => {
          if (
            panelRef.current &&
            !panelRef.current.contains(e.target as Node)
          ) {
            setDrawerOpen(false);
          }
        }}
        className="app-dialog"
      >
        <div
          ref={panelRef}
          className="dialog-drawer-left flex flex-col justify-between p-5"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <div className="flex items-center gap-2.5">
                <BrandMark className="h-7 w-7" />
                <div>
                  <p className="font-heading text-[16px] font-bold text-[var(--text)]">
                    <span className="text-[var(--accent-link)]">GovIT</span> Jobs India
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Verified CS &amp; IT Recruitment
                  </p>
                </div>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="px-3 py-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] text-[13px] font-medium text-[var(--text)] cursor-pointer"
              >
                Close
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="space-y-4">
              <ul className="space-y-1">
                {[
                  ...PRIMARY_LINKS,
                  {
                    href: "/closing-soon",
                    label: `Closing Soon (${closingSoonCount})`,
                  },
                  { href: "/saved", label: `Saved Jobs (${savedIds.length})` },
                  { href: "/qualifications", label: "Qualifications" },
                  { href: "/archive", label: "Archive" },
                  { href: "/about", label: "Methodology" },
                ].map((item) => {
                  const active = isRouteActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setDrawerOpen(false)}
                        className={`block px-3 py-2.5 rounded-[8px] text-[14px] font-medium transition-colors ${
                          active
                            ? "bg-[var(--elevated)] text-[var(--text)] border-s-2 border-[var(--accent)] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--card)] hover:text-[var(--text)]"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <p className="pt-4 border-t border-[var(--border)] text-[12px] text-[var(--text-muted)]">
            Official PDF notifications always take precedence over automated
            summaries.
          </p>
        </div>
      </dialog>
    </header>
  );
}
