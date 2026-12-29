/** Thesis page is a vertical carousel of thesis pictures, and a direct picture link still loads the page. */

import { siteUrl } from "./site.mjs";

const base = await siteUrl();
const catalog = await fetch(`${base}/api/artwork`).then((response) => response.json());
const thesisWorks = (catalog.works ?? []).filter((item) => item.group === "thesis");
if (thesisWorks.length === 0) {
  console.error("No thesis pictures were returned.");
  process.exit(1);
}

const thesis = await fetch(`${base}/portfolio/thesis`).then((response) => response.text());
if (!thesis.includes("data-thesis-page") || !thesis.includes("carousel")) {
  console.error("The thesis page did not draw the picture carousel.");
  process.exit(1);
}

if (thesis.includes("data-thesis-grid") || />\s*THESIS\s*</.test(thesis)) {
  console.error("The thesis page still showed the old grid or kicker.");
  process.exit(1);
}

for (const work of thesisWorks) {
  if (!thesis.includes(work.id) && !thesis.includes(work.src) && !thesis.includes(work.title)) {
    console.error(`The thesis carousel did not include ${work.id}.`);
    process.exit(1);
  }
}

const first = thesisWorks[0];
const linked = await fetch(`${base}/portfolio/thesis?picture=${encodeURIComponent(first.id)}`).then((response) => response.text());
if (!linked.includes("Personal Spaces") && !linked.includes(first.title)) {
  console.error("A direct thesis picture link did not load the page.");
  process.exit(1);
}

const detail = await fetch(`${base}/portfolio/work/${first.id}?from=${encodeURIComponent("/portfolio/thesis")}`).then((response) => response.text());
if (!detail.includes(first.title) && !detail.includes(first.src)) {
  console.error("The thesis picture page did not load.");
  process.exit(1);
}

console.log("thesis carousel", thesisWorks.length);
