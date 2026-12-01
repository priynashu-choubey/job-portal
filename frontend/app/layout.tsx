import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getActiveVacancies, getCrawlState, getSources, isClosingSoon } from "@/lib/data";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "GovIT Jobs India — Government CS & IT Recruitment Platform",
    template: "%s | GovIT Jobs India",
  },
  description:
    "Discover, filter, and verify Computer Science and IT recruitment opportunities across Indian government departments, PSUs, IITs/NITs, and state portals.",
  openGraph: {
    siteName: "GovIT Jobs India",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary",
  },
};

function getLatestTimestamp(timestamps: Array<string | null | undefined>): string | null {
  const valid = timestamps.filter((t): t is string => Boolean(t));
  if (valid.length === 0) return null;
  return valid.sort((a, b) => b.localeCompare(a))[0];
}

const THEME_INIT_SCRIPT = `try{var s=localStorage.getItem("govit_theme");if(s==="light"||s==="dark")document.querySelector('meta[name="color-scheme"]').content=s;}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const active = getActiveVacancies();
  const sources = getSources();
  const crawlState = getCrawlState();
  const closingSoonCount = active.filter((v) => isClosingSoon(v, 7)).length;
  const lastUpdatedAt = getLatestTimestamp([
    crawlState?.last_run_at,
    ...active.map((v) => v.last_updated_at),
    ...sources.map((s) => s.last_checked_at),
  ]);

  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <meta name="theme-color" content="#101112" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Manrope:wght@500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-[var(--accent)] focus:text-[var(--accent-fg)] focus:rounded-[6px] text-[13px] font-semibold"
        >
          Skip to main content
        </a>

        <SiteHeader closingSoonCount={closingSoonCount} />

        <main
          id="main-content"
          className="flex-1 max-w-[1280px] w-full min-w-0 mx-auto px-4 sm:px-6 py-7 sm:py-9"
        >
          {children}
        </main>

        <SiteFooter
          lastUpdatedAt={lastUpdatedAt}
          sourcesCount={sources.length}
          activeCount={active.length}
        />
      </body>
    </html>
  );
}
