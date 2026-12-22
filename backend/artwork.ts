import type { SizedArtwork } from "@/backend/content-types";

/**
 * Picture files for the site. Title, year, and medium stay as placeholders
 * until the real ones are filled in. Width and height match the files in public/artwork.
 */

const placeholder = {
  title: "title",
  year: "year",
  medium: "medium",
} as const;

function work(src: string, width: number, height: number): SizedArtwork {
  const id = src.slice("/artwork/".length, -".jpg".length);

  return { id, src, width, height, ...placeholder };
}

/** Pictures that are not part of the thesis. */
export const portfolioWorks: SizedArtwork[] = [
  work("/artwork/window.jpg", 1600, 771),
  work("/artwork/two-figures.jpg", 1591, 3588),
  work("/artwork/portrait.jpg", 1600, 1914),
  work("/artwork/fruit.jpg", 1600, 1432),
  work("/artwork/toaster.jpg", 1600, 1285),
  work("/artwork/blocks.jpg", 1600, 1414),
  work("/artwork/pipes.jpg", 1600, 1317),
  work("/artwork/panda.jpg", 1600, 2000),
  work("/artwork/forms.jpg", 1600, 1210),
  work("/artwork/flowers.jpg", 1600, 2076),
  work("/artwork/gallery.jpg", 1600, 1317),
  work("/artwork/trees.jpg", 1600, 2156),
  work("/artwork/snow.jpg", 1600, 1251),
  work("/artwork/hills.jpg", 1546, 1100),
  work("/artwork/bridge.jpg", 1600, 1140),
  work("/artwork/onions.jpg", 1600, 1972),
  work("/artwork/corridor.jpg", 750, 498),
  work("/artwork/elephant.jpg", 1600, 2133),
];

/** The six pictures in old web files/Thesis Images, in folder order. */
export const thesisWorks: SizedArtwork[] = [
  work("/artwork/table.jpg", 1600, 1264),
  work("/artwork/street.jpg", 1600, 2063),
  work("/artwork/elephant-drawing.jpg", 1600, 1229),
  work("/artwork/paper.jpg", 1600, 1229),
  work("/artwork/rabbit.jpg", 1600, 1241),
  work("/artwork/interior.jpg", 1600, 2073),
];

/** Which part of a picture the home reel shows. Zoom 1 is the normal fit. */
export type PictureCrop = {
  x: number;
  y: number;
  zoom: number;
};

/** How one portfolio tile is framed. The home reel keeps its own crop.
 * Thesis thumbnails use crop.x and crop.y as the focus point.
 * Thesis lightbox and the picture page use frame, border, and padding. */
export type AlbumSettings = {
  crop?: PictureCrop;
  frame?: { width: number; height: number; locked?: boolean };
  border?: { color: string; width: number; padding?: number };
};

export const thesisThumbRatios = ["4:3", "3:2", "16:9"] as const;
export type ThesisThumbRatio = (typeof thesisThumbRatios)[number];
export type ThesisCaptions = "under" | "hover";

export function readThesisRatio(value: unknown): ThesisThumbRatio {
  return value === "3:2" || value === "16:9" ? value : "4:3";
}

export function readThesisCaptions(value: unknown): ThesisCaptions {
  return value === "hover" ? "hover" : "under";
}

export function thesisRatioSize(ratio: ThesisThumbRatio) {
  if (ratio === "3:2") return { width: 3, height: 2 };
  if (ratio === "16:9") return { width: 16, height: 9 };
  return { width: 4, height: 3 };
}

/** Saved crop x/y, or the center when none is stored. */
export function thesisFocus(work: CatalogWork) {
  const x = work.album?.crop?.x;
  const y = work.album?.crop?.y;
  return {
    x: typeof x === "number" ? Math.min(1, Math.max(0, x)) : 0.5,
    y: typeof y === "number" ? Math.min(1, Math.max(0, y)) : 0.5,
  };
}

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

/** Empty values and the starter words title, medium, and year stay hidden from visitors. */
export function shownFact(value: string | undefined, placeholder: "title" | "medium" | "year") {
  const text = value?.trim() ?? "";
  if (!text || text.toLowerCase() === placeholder) return "";
  return text;
}

export function artworkFacts(work: { title?: string; medium?: string; year?: string }) {
  return {
    title: shownFact(work.title, "title"),
    medium: shownFact(work.medium, "medium"),
    year: shownFact(work.year, "year"),
  };
}

/** True when the editor still needs a real title, medium, or year. */
export function artworkNeedsDetails(work: { title?: string; medium?: string; year?: string }) {
  const facts = artworkFacts(work);
  return !facts.title || !facts.medium || !facts.year;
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
  const focal = marked ?? ordered.find((item) => item.id === "two-figures") ?? ordered[0];
  if (!focal) return ordered;
  return [focal, ...shuffle(ordered.filter((item) => item.id !== focal.id), random)];
}

/** The pictures shipped with the site, before anyone adds or removes one. */
export function defaultCatalog(): CatalogWork[] {
  return [
    ...portfolioWorks.map((item) => ({ ...item, group: "portfolio" as const })),
    ...thesisWorks.map((item) => ({ ...item, group: "thesis" as const })),
  ];
}

export function findWork(id: string) {
  return defaultCatalog().find((item) => item.id === id) ?? null;
}
