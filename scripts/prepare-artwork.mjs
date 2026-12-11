// Makes smaller copies of the pictures in "old web files" for the website.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = "old web files";
const outDir = path.join("public", "artwork");

const files = [
  ["IMG_5139.jpeg", "window.jpg"],
  ["63595828869__DD9C1CA9-EEFA-42B7-A74F-9F37DD3D50F7.jpeg", "two-figures.jpg"],
  ["Machado_Dhiogo_10 copy.jpeg", "portrait.jpg"],
  ["Machado_Dhiogo_5b copy.jpeg", "fruit.jpg"],
  ["Thesis Images/IMG_1306.JPG", "table.jpg"],
  ["Thesis Images/IMG_1307.JPG", "street.jpg"],
  ["IMG_6987.jpeg", "toaster.jpg"],
  ["IMG_3778.jpeg", "blocks.jpg"],
  ["IMG_3876.jpeg", "pipes.jpg"],
  ["IMG_6285.jpeg", "panda.jpg"],
  ["Thesis Images/IMG_1311.JPG", "interior.jpg"],
  ["IMG_4869.jpeg", "forms.jpg"],
  ["IMG_1980.jpeg", "flowers.jpg"],
  ["IMG_9942.jpeg", "gallery.jpg"],
  ["Thesis Images/IMG_1308.JPG", "elephant-drawing.jpg"],
  ["Thesis Images/IMG_1309.JPG", "paper.jpg"],
  ["IMG_6272.jpeg", "trees.jpg"],
  ["IMG_1966.jpeg", "snow.jpg"],
  ["Machado_Dhiogo_9c copy.jpeg", "hills.jpg"],
  ["Thesis Images/IMG_1310.JPG", "rabbit.jpg"],
  ["IMG_9648.jpeg", "bridge.jpg"],
  ["IMG_3779.jpeg", "onions.jpg"],
  ["IMG_7955.jpeg", "corridor.jpg"],
  ["IMG_3418.jpeg", "elephant.jpg"],
];

fs.mkdirSync(outDir, { recursive: true });

for (const [src, dest] of files) {
  await sharp(path.join(root, src))
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toFile(path.join(outDir, dest));
  console.log(dest);
}
