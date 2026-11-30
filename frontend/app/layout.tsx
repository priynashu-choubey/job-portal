import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getActiveVacancies, getSources, isClosingSoon } from "@/lib/data";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "GovIT Jobs India — Government CS & IT Recruitment Directory",
    template: "%s | GovIT Jobs India",
  },
  description:
    "Editorial directory of verified Computer Science and IT recruitment across Central Government bodies, PSUs, IITs/NITs, and Madhya Pradesh portals.",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const active = getActiveVacancies();
  const sources = getSources();
  const closingSoonCount = active.filter((v) => isClosingSoon(v, 7)).length;
  const lastUpdatedAt = getLatestTimestamp([
    ...active.map((v) => v.last_updated_at),
    ...sources.map((s) => s.last_checked_at),
  ]);

  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#F7F7F5" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased text-[#17212B] bg-[#F7F7F5]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-[#174A7E] focus:text-white focus:rounded-sm text-[12px] font-heading font-semibold"
        >
          Skip to main content
        </a>

        <SiteHeader closingSoonCount={closingSoonCount} />

        <main
          id="main-content"
          className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9"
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
