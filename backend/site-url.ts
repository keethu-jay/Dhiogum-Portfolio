/** Public site address for sitemap, robots, and sharing tags. */
export function siteUrl() {
  const named = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (named) return named;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
