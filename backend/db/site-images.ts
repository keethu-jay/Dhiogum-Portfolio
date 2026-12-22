/** Header and About pictures stored as rows, with a crop for each one. */
import { getSupabase, isMissingTable } from "@/backend/supabase";

export type SiteImage = {
  key: string;
  imageUrl: string;
  alt: string;
  crop: { x: number; y: number; zoom: number } | null;
};

export const defaultSiteImages: SiteImage[] = [
  { key: "header-vases", imageUrl: "/header-vases.png", alt: "", crop: null },
  { key: "about-portrait", imageUrl: "/about-portrait.jpg", alt: "Dhiogo Machado", crop: null },
];

function readCrop(value: unknown): SiteImage["crop"] {
  if (!value || typeof value !== "object") return null;
  const crop = value as { x?: unknown; y?: unknown; zoom?: unknown };
  if (typeof crop.x !== "number" || typeof crop.y !== "number" || typeof crop.zoom !== "number") return null;
  return { x: crop.x, y: crop.y, zoom: crop.zoom };
}

export async function readSiteImages(): Promise<SiteImage[]> {
  const supabase = getSupabase();
  if (!supabase) return defaultSiteImages;

  const { data, error } = await supabase.from("site_images").select("key, image_url, alt, crop");
  if (error || !data) return defaultSiteImages;
  if (data.length === 0) {
    await supabase.from("site_images").upsert(
      defaultSiteImages.map((image) => ({
        key: image.key,
        image_url: image.imageUrl,
        alt: image.alt,
        crop: image.crop,
      })),
    );
    return defaultSiteImages;
  }

  const found = new Map(
    data.map((row) => [
      row.key as string,
      {
        key: row.key as string,
        imageUrl: typeof row.image_url === "string" ? row.image_url : "",
        alt: typeof row.alt === "string" ? row.alt : "",
        crop: readCrop(row.crop),
      },
    ]),
  );

  return defaultSiteImages.map((image) => found.get(image.key) ?? image);
}

export async function saveSiteImage(image: SiteImage) {
  const supabase = getSupabase();
  if (!supabase) return "Supabase is not configured.";
  const saved = await supabase.from("site_images").upsert({
    key: image.key,
    image_url: image.imageUrl,
    alt: image.alt,
    crop: image.crop,
  });
  if (saved.error) {
    return isMissingTable(saved.error.code)
      ? "The site images table is missing. Run backend/database.sql in the Supabase SQL editor."
      : "That picture could not be saved.";
  }
  return null;
}
