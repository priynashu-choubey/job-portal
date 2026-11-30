import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "GovIT Jobs India — Government CS & IT Recruitment Directory",
    template: "%s | GovIT Jobs India",
  },
  description:
    "Editorial directory of verified Computer Science and IT recruitment across Central Government bodies, PSUs, IITs/NITs, and state portals.",
  openGraph: {
    siteName: "GovIT Jobs India",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content="#0E1220" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-[var(--btn-bg)] focus:text-[var(--btn-text)] text-[12px] font-semibold"
        >
          Skip to main content
        </a>

        <SiteHeader />

        <main
          id="main-content"
          className="flex-1 w-full max-w-[860px] mx-auto px-5 sm:px-6 pt-8 pb-12 sm:pt-10 sm:pb-16"
        >
          {children}
        </main>

        <SiteFooter />
      </body>
    </html>
  );
}
