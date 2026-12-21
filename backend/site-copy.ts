import { getSupabase } from "@/backend/supabase";
import { defaultSiteCopy, readCopy, type SiteCopy } from "@/backend/site-words";
import { writeBackup } from "@/backend/backup";

/** Saved site words. Each phrase is one row in site_text. */

function copyFromRows(rows: { key: string; value: string }[]): SiteCopy {
  const raw: Record<string, unknown> = {};
  for (const row of rows) {
    if (row.key === "contactLines" || row.key === "contactBox") {
      try {
        raw[row.key] = JSON.parse(row.value);
      } catch {
        raw[row.key] = row.key === "contactLines" ? [] : null;
      }
    } else {
      raw[row.key] = row.value;
    }
  }
  return readCopy(raw);
}

function rowsFromCopy(copy: SiteCopy) {
  return Object.entries(copy).map(([key, value]) => ({
    key,
    value: typeof value === "string" ? value : JSON.stringify(value),
  }));
}

export async function readSiteCopy(): Promise<SiteCopy> {
  const supabase = getSupabase();
  if (!supabase) return defaultSiteCopy;

  const { data, error } = await supabase.from("site_text").select("key, value");
  if (error || !data) return defaultSiteCopy;

  const copy = data.length === 0 ? defaultSiteCopy : copyFromRows(data as { key: string; value: string }[]);
  const have = new Set((data as { key: string }[]).map((row) => row.key));
  const missing = rowsFromCopy(copy).filter((row) => !have.has(row.key));
  if (missing.length > 0) await supabase.from("site_text").upsert(missing);
  return copy;
}

export async function saveSiteCopy(patch: Partial<SiteCopy>) {
  const supabase = getSupabase();
  if (!supabase) return null;
  const next = readCopy({ ...(await readSiteCopy()), ...patch });

  const probe = await supabase.from("site_text").select("key").limit(1);
  if (probe.error) {
    await writeBackup(`copy-${Date.now()}.json`, JSON.stringify(next));
    return null;
  }

  const saved = await supabase.from("site_text").upsert(rowsFromCopy(next));
  if (saved.error) {
    await writeBackup(`copy-${Date.now()}.json`, JSON.stringify(next));
    return null;
  }
  return next;
}

/** One extra phrase that is not part of the contact form copy. */
export async function readSitePhrase(key: string, fallback: string) {
  const supabase = getSupabase();
  if (!supabase) return fallback;
  const { data, error } = await supabase.from("site_text").select("value").eq("key", key).maybeSingle();
  if (error || !data?.value) return fallback;
  return data.value;
}
