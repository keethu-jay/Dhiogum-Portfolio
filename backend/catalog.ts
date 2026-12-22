import { normalizeOrders, type CatalogWork } from "@/backend/artwork";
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

  // Every save rewrites order to 0..n-1 so a drag, add, or delete cannot leave a gap or a repeat.
  const ordered = normalizeOrders(works);
  const saved = await writeArtworkRows(ordered);
  if (saved) await writeBackup(`catalog-${Date.now()}.json`, JSON.stringify({ works: ordered }));
  return saved;
}
