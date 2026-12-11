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

export function findWork(id: string) {
  return [...portfolioWorks, ...thesisWorks].find((item) => item.id === id) ?? null;
}
