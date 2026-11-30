"use client";

import Link from "next/link";
import { useState } from "react";
import { useSavedVacancies } from "@/lib/saved";

type ThemeMode = "dark" | "light";

export function SiteHeader() {
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const { savedIds } = useSavedVacancies();

  const applyTheme = (next: ThemeMode) => {
    setTheme(next);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = next;
      const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
      if (colorSchemeMeta) {
        colorSchemeMeta.setAttribute("content", next);
      }
      const themeColorMeta = document.querySelector('meta[name="theme-color"]');
      if (themeColorMeta) {
        themeColorMeta.setAttribute("content", next === "dark" ? "#0E1220" : "#F3F3EF");
      }
    }
  };

  return (
    <header className="border-b border-[var(--rule)]">
      <div className="max-w-[860px] mx-auto px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          translate="no"
          className="font-serif-editorial text-[22px] sm:text-[24px] font-medium tracking-[-0.02em] text-[var(--text)] hover:text-[var(--accent)] transition-colors min-h-[44px] inline-flex items-center"
        >
          GovIT Jobs India
        </Link>

        <div className="flex items-center gap-5 sm:gap-6">
          <div
            role="group"
            aria-label="Color theme"
            className="inline-flex items-center border border-[var(--rule)]"
          >
            <button
              type="button"
              onClick={() => applyTheme("dark")}
              aria-pressed={theme === "dark"}
              className={`min-h-[44px] px-3 text-[12px] font-medium tracking-[0.02em] cursor-pointer transition-colors ${
                theme === "dark"
                  ? "bg-[var(--hover)] text-[var(--text)] font-semibold"
                  : "text-[var(--muted)] hover:text-[var(--accent)]"
              }`}
            >
              Dark
            </button>
            <span className="w-px h-5 bg-[var(--rule)]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => applyTheme("light")}
              aria-pressed={theme === "light"}
              className={`min-h-[44px] px-3 text-[12px] font-medium tracking-[0.02em] cursor-pointer transition-colors ${
                theme === "light"
                  ? "bg-[var(--hover)] text-[var(--text)] font-semibold"
                  : "text-[var(--muted)] hover:text-[var(--accent)]"
              }`}
            >
              Light
            </button>
          </div>

          <Link
            href="/saved"
            className="editorial-link min-h-[44px] inline-flex items-center text-[13px] font-medium tabular-nums"
          >
            Saved ({savedIds.length})
          </Link>
        </div>
      </div>
    </header>
  );
}
