import { defaultCatalog, type CatalogWork } from "@/backend/artwork";
import { getSupabase } from "@/backend/supabase";

/**
 * The live picture list. New uploads and caption edits are stored in Supabase
 * as one file, so the grid can change without a database table.
 * If that file is not there yet, the site uses the pictures it shipped with.
 */

const bucket = "artwork";
const file = "catalog.json";

function isWork(value: unknown): value is CatalogWork {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as CatalogWork;
  return (
    typeof item.id === "string" &&
    typeof item.src === "string" &&
    (item.src.startsWith("/") || item.src.startsWith("https://")) &&
    typeof item.title === "string" &&
    typeof item.year === "string" &&
    typeof item.medium === "string" &&
    typeof item.width === "number" &&
    typeof item.height === "number" &&
    (item.group === "portfolio" || item.group === "thesis")
  );
}

export async function loadCatalog(): Promise<CatalogWork[]> {
  const supabase = getSupabase();
  if (!supabase) {
    return defaultCatalog();
  }

  const downloaded = await supabase.storage.from(bucket).download(file);
  if (downloaded.error) {
    return defaultCatalog();
  }

  try {
    const parsed = JSON.parse(await downloaded.data.text()) as { works?: unknown };
    if (!Array.isArray(parsed.works)) {
      return defaultCatalog();
    }

    return parsed.works.filter(isWork);
  } catch {
    return defaultCatalog();
  }
}

export async function findStoredWork(id: string) {
  const works = await loadCatalog();
  return works.find((item) => item.id === id) ?? null;
}

export async function saveCatalog(works: CatalogWork[]) {
  const supabase = getSupabase();
  if (!supabase) {
    return "Supabase is not configured.";
  }

  const created = await supabase.storage.createBucket(bucket, { public: true });
  if (created.error && !/already exists/i.test(created.error.message)) {
    return "Supabase could not store the picture list.";
  }

  const uploaded = await supabase.storage.from(bucket).upload(file, JSON.stringify({ works }), {
    upsert: true,
    contentType: "application/json",
  });

  return uploaded.error ? "Supabase could not store the picture list." : null;
}
