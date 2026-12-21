import { defaultCatalog, type AlbumSettings, type CatalogWork, type PictureCrop } from "@/backend/artwork";
import { getSupabase, isMissingTable } from "@/backend/supabase";

/** One artwork row, including the crop and album frame the editor saves. */

type ArtworkRow = {
  id: string;
  title: string;
  medium: string;
  year: string;
  image_url: string;
  alt: string;
  width: number;
  height: number;
  crop_x: number | null;
  crop_y: number | null;
  crop_zoom: number | null;
  album: AlbumSettings | null;
  sort_order: number;
  visible: boolean;
  picture_group: "portfolio" | "thesis";
  home_focal: boolean;
};

function cropOf(row: ArtworkRow): PictureCrop | undefined {
  if (row.crop_x == null || row.crop_y == null || row.crop_zoom == null) return undefined;
  return { x: row.crop_x, y: row.crop_y, zoom: row.crop_zoom };
}

export function workFromRow(row: ArtworkRow): CatalogWork {
  return {
    id: row.id,
    src: row.image_url,
    width: row.width,
    height: row.height,
    title: row.title,
    year: row.year,
    medium: row.medium,
    group: row.picture_group,
    crop: cropOf(row),
    album: row.album ?? undefined,
    order: row.sort_order,
    homeFocal: row.home_focal,
  };
}

export function rowFromWork(work: CatalogWork, index: number): ArtworkRow {
  return {
    id: work.id,
    title: work.title,
    medium: work.medium,
    year: work.year,
    image_url: work.src,
    alt: work.title,
    width: work.width,
    height: work.height,
    crop_x: work.crop?.x ?? null,
    crop_y: work.crop?.y ?? null,
    crop_zoom: work.crop?.zoom ?? null,
    album: work.album ?? null,
    sort_order: typeof work.order === "number" ? work.order : index,
    visible: true,
    picture_group: work.group,
    home_focal: work.homeFocal === true,
  };
}

export async function readArtworkRows(): Promise<CatalogWork[] | "missing" | "error"> {
  const supabase = getSupabase();
  if (!supabase) return "missing";

  const { data, error } = await supabase
    .from("artworks")
    .select("id, title, medium, year, image_url, alt, width, height, crop_x, crop_y, crop_zoom, album, sort_order, visible, picture_group, home_focal")
    .eq("visible", true)
    .order("sort_order", { ascending: true });

  if (error) return isMissingTable(error.code) ? "missing" : "error";
  return ((data ?? []) as ArtworkRow[]).map(workFromRow);
}

export async function writeArtworkRows(works: CatalogWork[]) {
  const supabase = getSupabase();
  if (!supabase) return "Supabase is not configured.";

  const rows = works.map(rowFromWork);
  const saved = await supabase.from("artworks").upsert(rows);
  if (saved.error) return "Supabase could not store the picture list.";

  const kept = new Set(works.map((work) => work.id));
  const existing = await supabase.from("artworks").select("id");
  if (existing.error) return "Supabase could not store the picture list.";
  const removed = (existing.data ?? []).map((row) => row.id as string).filter((id) => !kept.has(id));
  if (removed.length > 0) {
    const hidden = await supabase.from("artworks").update({ visible: false, updated_at: new Date().toISOString() }).in("id", removed);
    if (hidden.error) return "Supabase could not store the picture list.";
  }

  return null;
}

export async function seedArtworks(works: CatalogWork[]) {
  const current = await readArtworkRows();
  if (current === "missing" || current === "error") return current;
  if (current.length > 0) return current;
  const stored = await writeArtworkRows(works.length > 0 ? works : defaultCatalog());
  if (stored) return "error";
  return readArtworkRows();
}
