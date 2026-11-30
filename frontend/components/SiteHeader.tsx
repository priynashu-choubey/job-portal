"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSavedVacancies } from "@/lib/saved";

interface SiteHeaderProps {
  closingSoonCount?: number;
}

const PRIMARY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/jobs", label: "All Jobs" },
  { href: "/permanent-jobs", label: "Permanent" },
  { href: "/contractual-jobs", label: "Contractual" },
  { href: "/outsourcing-jobs", label: "Outsourced" },
  { href: "/madhya-pradesh", label: "Madhya Pradesh" },
  { href: "/notices", label: "Notices" },
  { href: "/organizations", label: "Organizations" },
  { href: "/sources", label: "Sources" },
];

const SECONDARY_LINKS = [
  { href: "/qualifications", label: "Qualifications" },
  { href: "/archive", label: "Archive" },
  { href: "/about", label: "Methodology" },
];

export function SiteHeader({ closingSoonCount = 0 }: SiteHeaderProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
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

  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  return (
    <header className="bg-[#FFFFFF] border-b border-[#DDE1E5] sticky top-0 z-30">
      <div className="h-[3px] w-full bg-[#174A7E]" aria-hidden="true" />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        <Link
          href="/"
          translate="no"
          className="inline-flex items-baseline gap-3 min-w-0 group"
        >
          <span className="font-heading text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] text-[#17212B] group-hover:text-[#174A7E] transition-colors">
            GovIT Jobs India
          </span>
          <span className="hidden md:inline-block text-[12px] font-normal text-[#596575] border-s border-[#DDE1E5] ps-3">
            Verified Government CS/IT Careers
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/closing-soon"
            aria-current={isRouteActive("/closing-soon") ? "page" : undefined}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-heading font-medium rounded-sm border transition-colors ${
              isRouteActive("/closing-soon")
                ? "border-[#B47B35] bg-[#FDF8F2] text-[#9A681B]"
                : "border-transparent text-[#9A681B] hover:border-[#DDE1E5] hover:bg-[#F7F7F5]"
            }`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#B47B35]"
              aria-hidden="true"
            />
            <span>Closing Soon</span>
            <span className="tabular-nums font-semibold">({closingSoonCount})</span>
          </Link>

          <Link
            href="/saved"
            aria-current={isRouteActive("/saved") ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-heading font-semibold rounded-sm border transition-colors ${
              isRouteActive("/saved")
                ? "bg-[#174A7E] border-[#174A7E] text-white"
                : "bg-[#FFFFFF] border-[#DDE1E5] text-[#17212B] hover:border-[#174A7E] hover:text-[#174A7E]"
            }`}
          >
            <span>Saved Jobs</span>
            <span className="tabular-nums">({savedIds.length})</span>
          </Link>

          <button
            ref={openBtnRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-heading font-semibold border border-[#DDE1E5] rounded-sm text-[#17212B] bg-[#FFFFFF] hover:bg-[#F0F2F3]"
          >
            Menu
          </button>
        </div>
      </div>

      <div className="hidden lg:block border-t border-[#DDE1E5] bg-[#F7F7F5]">
        <nav
          aria-label="Primary"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"
        >
          <ul className="flex items-center gap-1 -mb-px">
            {PRIMARY_LINKS.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="nav-link-item font-heading"
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <ul className="flex items-center gap-4 text-[12px] font-heading text-[#596575] shrink-0">
            {SECONDARY_LINKS.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`py-2 hover:text-[#17212B] transition-colors ${
                      active ? "text-[#174A7E] font-semibold underline underline-offset-4" : ""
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

      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Site navigation"
        onClose={() => {
          setDrawerOpen(false);
          openBtnRef.current?.focus();
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) closeDrawer();
        }}
        className="nav-drawer"
      >
        <div className="nav-drawer-panel flex flex-col justify-between p-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#DDE1E5] pb-3.5">
              <div>
                <p className="font-heading text-[16px] font-semibold text-[#17212B]">
                  GovIT Jobs India
                </p>
                <p className="text-[12px] text-[#596575]">
                  Verified Government CS/IT Careers
                </p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                className="px-2.5 py-1.5 text-[12px] font-heading font-medium border border-[#DDE1E5] rounded-sm text-[#17212B] hover:bg-[#F0F2F3]"
              >
                Close
              </button>
            </div>

            <nav aria-label="Mobile directory navigation" className="space-y-4">
              <div>
                <p className="font-heading text-[11px] font-semibold uppercase tracking-[0.06em] text-[#596575] mb-2">
                  Recruitment Directory
                </p>
                <ul className="divide-y divide-[#DDE1E5] border-y border-[#DDE1E5]">
                  {[
                    ...PRIMARY_LINKS,
                    { href: "/closing-soon", label: `Closing Soon (${closingSoonCount})` },
                    { href: "/saved", label: `Saved Jobs (${savedIds.length})` },
                  ].map((item) => {
                    const active = isRouteActive(item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={closeDrawer}
                          className={`block py-2.5 px-2 text-[14px] font-heading ${
                            active
                              ? "text-[#174A7E] font-semibold bg-[#F0F2F3] border-s-2 border-[#174A7E]"
                              : "text-[#17212B] hover:bg-[#F7F7F5]"
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <p className="font-heading text-[11px] font-semibold uppercase tracking-[0.06em] text-[#596575] mb-2">
                  Reference
                </p>
                <ul className="space-y-1">
                  {SECONDARY_LINKS.map((item) => {
                    const active = isRouteActive(item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={closeDrawer}
                          className={`block py-2 px-2 text-[13px] font-heading ${
                            active
                              ? "text-[#174A7E] font-semibold underline"
                              : "text-[#596575] hover:text-[#17212B]"
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </nav>
          </div>

          <p className="pt-4 border-t border-[#DDE1E5] text-[12px] text-[#596575] leading-relaxed">
            Official recruitment PDFs always take precedence over automated summaries.
          </p>
        </div>
      </dialog>
    </header>
  );
}
