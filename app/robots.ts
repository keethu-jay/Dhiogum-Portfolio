import type { MetadataRoute } from "next";
import { siteUrl } from "@/backend/site-url";

/** Search engines may read the public site. The editor and API stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/edit", "/puck", "/settings", "/api/", "/*/edit"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
