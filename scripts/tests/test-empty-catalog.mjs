import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { picturesFromRead } from "../../backend/pictures-from-read.mjs";

/** Empty, missing, and failed catalog reads stay empty. Deleting the last picture does not refill the list. */

const catalogSource = readFileSync(resolve("backend/catalog.ts"), "utf8");
assert.equal(catalogSource.includes("seedArtworks"), false, "loadCatalog must not seed the table.");
assert.equal(catalogSource.includes("defaultCatalog"), false, "loadCatalog must not fall back to built-in pictures.");
assert.match(catalogSource, /picturesFromRead/);

assert.deepEqual(picturesFromRead([]), []);
assert.deepEqual(picturesFromRead("missing"), []);
assert.deepEqual(picturesFromRead("error"), []);

const one = [{ id: "last-picture", title: "title" }];
assert.equal(picturesFromRead(one).length, 1);
const afterDelete = picturesFromRead(one).filter((item) => item.id !== "last-picture");
assert.deepEqual(picturesFromRead(afterDelete), []);

const home = readFileSync(resolve("frontend/components/home-carousel.tsx"), "utf8");
assert.match(home, /copy\.noPictures/);
assert.match(home, /if \(!editing\) return <p className="sr-only">\{copy\.noPictures\}<\/p>/);

console.log("empty catalog stays empty");
