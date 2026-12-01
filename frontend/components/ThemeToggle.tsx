"use client";

import { useEffect, useState } from "react";

const THEME_KEY = "govit_theme";

function readTheme(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  return meta?.content === "light" ? "light" : "dark";
}

export function ThemeToggle() {
  const [scheme, setScheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setScheme(readTheme());
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY && (e.newValue === "light" || e.newValue === "dark")) {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
        if (meta) meta.content = e.newValue;
        setScheme(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleTheme = () => {
    const next = scheme === "dark" ? "light" : "dark";
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) meta.content = next;
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore restricted storage
    }
    setScheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${scheme === "dark" ? "light" : "dark"} theme`}
      title={`Switch to ${scheme === "dark" ? "light" : "dark"} theme`}
      className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--elevated)] text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors cursor-pointer"
    >
      {scheme === "dark" ? (
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
        </svg>
      ) : (
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
      <span className="hidden sm:inline">{scheme === "dark" ? "Light" : "Dark"}</span>
    </button>
  );
}
