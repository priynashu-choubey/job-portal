import type { MetadataRoute } from "next";
import { getAllVacancies } from "@/lib/data";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-static";

const STATIC_ROUTES = [
  "",
  "/jobs/",
  "/permanent-jobs/",
  "/contractual-jobs/",
  "/outsourcing-jobs/",
  "/madhya-pradesh/",
  "/project-jobs/",
  "/closing-soon/",
  "/new-jobs/",
  "/notices/",
  "/organizations/",
  "/sources/",
  "/qualifications/",
  "/archive/",
  "/about/",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${siteUrl}${route || "/"}`,
    lastModified: now,
  }));

  const jobEntries: MetadataRoute.Sitemap = getAllVacancies().map((v) => ({
    url: `${siteUrl}/job/${v.vacancy_id}/`,
    lastModified: v.last_updated_at ? new Date(v.last_updated_at) : now,
  }));

  return [...staticEntries, ...jobEntries];
}
