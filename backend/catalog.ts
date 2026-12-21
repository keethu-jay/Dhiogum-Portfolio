import { defaultCatalog, type CatalogWork } from "@/backend/artwork";
import { readArtworkRows, seedArtworks, writeArtworkRows } from "@/backend/db/artworks";
import { writeBackup } from "@/backend/backup";

/**
 * The live picture list. Each picture is one row in artworks.
 * An empty table is filled from the built-in pictures so a fresh project looks the same.
 */

export async function loadCatalog(): Promise<CatalogWork[]> {
  const rows = await readArtworkRows();
  if (rows === "missing" || rows === "error") return defaultCatalog();
  if (rows.length > 0) return rows;

  const seeded = await seedArtworks(defaultCatalog());
  return Array.isArray(seeded) && seeded.length > 0 ? seeded : defaultCatalog();
}

export async function findStoredWork(id: string) {
  const works = await loadCatalog();
  return works.find((item) => item.id === id) ?? null;
}

export async function saveCatalog(works: CatalogWork[]) {
  const rows = await readArtworkRows();
  if (rows === "missing") {
    return "The artworks table is missing. Run backend/database.sql in the Supabase SQL editor.";
  }
  if (rows === "error") {
    return "Supabase could not read the picture list.";
  }

  const saved = await writeArtworkRows(works);
  if (saved) await writeBackup(`catalog-${Date.now()}.json`, JSON.stringify({ works }));
  return saved;
}
