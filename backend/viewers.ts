import { getSupabase } from "@/backend/supabase";

/**
 * Unique browsers that have opened the public site.
 * count is the full total. days and pages are the visits recorded with a date.
 */

const bucket = "site";
const file = "viewers.json";

export type ViewerLog = {
  count: number;
  days: Record<string, number>;
  pages: Record<string, number>;
};

const empty: ViewerLog = { count: 0, days: {}, pages: {} };

function asCount(value: unknown) {
  return typeof value === "number" && value > 0 ? Math.floor(value) : 0;
}

function asMap(value: unknown) {
  if (!value || typeof value !== "object") return {};
  const next: Record<string, number> = {};
  for (const [key, count] of Object.entries(value)) {
    if (asCount(count) > 0 && key.length < 80) next[key] = asCount(count);
  }
  return next;
}

export async function readViewerLog(): Promise<ViewerLog> {
  const supabase = getSupabase();
  if (!supabase) return empty;

  const downloaded = await supabase.storage.from(bucket).download(file);
  if (downloaded.error) return empty;

  try {
    const parsed = JSON.parse(await downloaded.data.text()) as { count?: unknown; days?: unknown; pages?: unknown };
    return { count: asCount(parsed.count), days: asMap(parsed.days), pages: asMap(parsed.pages) };
  } catch {
    return empty;
  }
}

export async function readViewerCount() {
  return (await readViewerLog()).count;
}

export async function countViewer(path = "/") {
  const supabase = getSupabase();
  if (!supabase) return 0;

  const created = await supabase.storage.createBucket(bucket, { public: false });
  if (created.error && !/already exists/i.test(created.error.message)) {
    return readViewerCount();
  }

  const log = await readViewerLog();
  const day = new Date().toISOString().slice(0, 10);
  const page = /^\/[a-z0-9/-]*$/.test(path) && path.length < 80 ? path : "/";
  const next: ViewerLog = {
    count: log.count + 1,
    days: { ...log.days, [day]: (log.days[day] ?? 0) + 1 },
    pages: { ...log.pages, [page]: (log.pages[page] ?? 0) + 1 },
  };
  const uploaded = await supabase.storage.from(bucket).upload(file, JSON.stringify(next), {
    upsert: true,
    contentType: "application/json",
  });

  return uploaded.error ? log.count : next.count;
}
