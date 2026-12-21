import type { CatalogWork } from "@/backend/artwork";
import { readArtworkRows, writeArtworkRows } from "@/backend/db/artworks";
import { writeBackup } from "@/backend/backup";
import { picturesFromRead } from "@/backend/pictures-from-read.mjs";

/**
 * The live picture list. Each picture is one row in artworks.
 * The table is filled once by backend/migrate-tables.mjs. An empty table stays empty.
 */

export { picturesFromRead };

export async function loadCatalog(): Promise<CatalogWork[]> {
  return picturesFromRead(await readArtworkRows()) as CatalogWork[];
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
