import type { SizedArtwork } from "@/backend/content-types";

/** Picture types and the small helpers that order, frame, and describe them. */

/** Which part of a picture the home reel shows. Zoom 1 is the normal fit. */
export type PictureCrop = {
  x: number;
  y: number;
  zoom: number;
};

/** How one portfolio tile is framed. The home reel keeps its own crop.
 * Thesis carousel and the picture page use frame, border, and padding.
 * Saved crop values stay on the row and are ignored on the thesis page. */
export type AlbumSettings = {
  crop?: PictureCrop;
  frame?: { width: number; height: number; locked?: boolean };
  border?: { color: string; width: number; padding?: number };
};

export function thesisFrameOf(work: CatalogWork) {
  const width = work.album?.frame?.width ?? work.width;
  const height = work.album?.frame?.height ?? work.height;
  return {
    width: Math.min(4000, Math.max(40, Math.round(width))),
    height: Math.min(4000, Math.max(40, Math.round(height))),
    locked: work.album?.frame?.locked !== false,
  };
}

export function thesisBorderOf(work: CatalogWork) {
  return {
    color: work.album?.border?.color ?? "panel",
    width: work.album?.border?.width ?? 0,
    padding: work.album?.border?.padding ?? 0,
  };
}

export type CatalogWork = SizedArtwork & {
  group: "portfolio" | "thesis";
  crop?: PictureCrop;
  album?: AlbumSettings;
  /** Place in the portfolio grid. Missing values keep the saved list order. */
  order?: number;
  /** The home reel opens on this picture. Only one picture is marked. */
  homeFocal?: boolean;
};

/** Saved title, medium, or year. Only a blank value stays hidden. */
function shownFact(value: string | undefined) {
  return value?.trim() ?? "";
}

export function artworkFacts(work: { title?: string; medium?: string; year?: string }) {
  return {
    title: shownFact(work.title),
    medium: shownFact(work.medium),
    year: shownFact(work.year),
  };
}

/** Screen-reader name for a picture: title, medium, and year. */
export function artworkAlt(work: { title?: string; medium?: string; year?: string }) {
  const facts = artworkFacts(work);
  const parts = [facts.title, facts.medium, facts.year].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "Artwork";
}

/** Every artwork in the order chosen in the editor. Thesis pictures use the same order numbers. */
export function portfolioOrder(works: CatalogWork[]) {
  return works
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.order ?? a.index) - (b.item.order ?? b.index) || a.index - b.index)
    .map((entry) => entry.item);
}

/** Rewrite order so the list is 0, 1, 2… with no gaps and no repeats. */
export function normalizeOrders(works: CatalogWork[]) {
  return portfolioOrder(works).map((item, index) => ({ ...item, order: index }));
}

/** The same list with one entry moved to another place. */
export function moveItem<T>(list: T[], from: number, to: number) {
  const next = list.slice();
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

function shuffle<T>(items: T[], random: () => number) {
  const next = items.slice();
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const item = next[index];
    next[index] = next[swap] as T;
    next[swap] = item as T;
  }
  return next;
}

/** Home reel: every artwork, thesis included. The focal picture comes first, then the others in a random order. */
export function homeReel(works: CatalogWork[], random: () => number = Math.random) {
  const ordered = portfolioOrder(works);
  const marked = ordered.find((item) => item.homeFocal);
  const focal = marked ?? ordered[0];
  if (!focal) return ordered;
  return [focal, ...shuffle(ordered.filter((item) => item.id !== focal.id), random)];
}
