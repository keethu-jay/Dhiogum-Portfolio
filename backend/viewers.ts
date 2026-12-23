import { getSupabase } from "@/backend/supabase";

/**
 * Unique browsers that have opened the public site.
 * The database adds each visit in one statement, so two visits cannot overwrite each other.
 */

export type ViewerLog = {
  count: number;
  days: Record<string, number>;
  pages: Record<string, number>;
};

const empty: ViewerLog = { count: 0, days: {}, pages: {} };

function asCount(value: unknown) {
  return typeof value === "number" && value > 0 ? Math.floor(value) : 0;
}

export async function readViewerLog(): Promise<ViewerLog> {
  const supabase = getSupabase();
  if (!supabase) return empty;
  const { data, error } = await supabase.from("visit_counts").select("key, count");
  if (error || !data) return empty;

  const log: ViewerLog = { count: 0, days: {}, pages: {} };
  for (const row of data) {
    const key = String(row.key);
    const count = asCount(row.count);
    if (key === "total") log.count = count;
    else if (key.startsWith("day:")) log.days[key.slice(4)] = count;
    else if (key.startsWith("page:")) log.pages[key.slice(5)] = count;
  }
  return log;
}

export async function readViewerCount() {
  return (await readViewerLog()).count;
}

/** True when this request may add a unique-browser visit. */
export function visitMayCount(request: Request) {
  if (process.env.NODE_ENV !== "production") return false;
  if (process.env.VERCEL_ENV !== "production") return false;

  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").split(":")[0]?.toLowerCase() ?? "";
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".localhost")) return false;

  const agent = request.headers.get("user-agent") ?? "";
  if (!agent.trim()) return false;
  if (/bot|crawl|spider|slurp|facebookexternalhit|preview|headless|playwright|puppeteer|phantom|selenium|\bnode\b|undici|curl\/|wget\/|python-requests|go-http-client|axios\/|postman/i.test(agent)) {
    return false;
  }

  return true;
}

export async function countViewer(path = "/") {
  const supabase = getSupabase();
  if (!supabase) return 0;
  const day = new Date().toISOString().slice(0, 10);
  const page = /^\/[a-z0-9/-]*$/.test(path) && path.length < 80 ? path : "/";
  const bumped = await supabase.rpc("bump_visit", { p_day: day, p_page: page });
  if (!bumped.error && typeof bumped.data === "number") return bumped.data;
  return readViewerCount();
}
