import { getSupabase } from "@/backend/supabase";
import { defaultSiteCopy, readCopy, type SiteCopy } from "@/backend/site-words";

/** Saved name, menu word, and contact line. */

const bucket = "site";
const file = "copy.json";

export async function readSiteCopy(): Promise<SiteCopy> {
  const supabase = getSupabase();
  if (!supabase) return defaultSiteCopy;
  const downloaded = await supabase.storage.from(bucket).download(file);
  if (downloaded.error) return defaultSiteCopy;

  try {
    return readCopy(JSON.parse(await downloaded.data.text()));
  } catch {
    return defaultSiteCopy;
  }
}

export async function saveSiteCopy(patch: Partial<SiteCopy>) {
  const supabase = getSupabase();
  if (!supabase) return null;
  const created = await supabase.storage.createBucket(bucket, { public: false });
  if (created.error && !/already exists/i.test(created.error.message)) return null;

  const next = readCopy({ ...(await readSiteCopy()), ...patch });
  const uploaded = await supabase.storage.from(bucket).upload(file, JSON.stringify(next), {
    upsert: true,
    contentType: "application/json",
  });
  return uploaded.error ? null : next;
}
