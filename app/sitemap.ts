import type { MetadataRoute } from "next";
import { loadCatalog } from "@/backend/catalog";
import { loadMenu } from "@/backend/menu";
import { siteUrl } from "@/backend/site-url";

/** Public pages and picture pages for search engines. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const menu = await loadMenu();
  const works = await loadCatalog();
  const pages = menu.filter((item) => item.visible).map((item) => ({
    url: `${base}${item.path === "/" ? "" : item.path}`,
    changeFrequency: "weekly" as const,
    priority: item.path === "/" ? 1 : 0.7,
  }));

  return [
    ...pages,
    ...works.map((work) => ({
      url: `${base}/portfolio/work/${work.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}

export const dynamic = "force-dynamic";
