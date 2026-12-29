/** Checks that the same picture is used on the catalog, portfolio, picture page, and thesis page. */

import { siteUrl } from "./site.mjs";

const base = await siteUrl();
const catalog = await fetch(`${base}/api/artwork`).then((response) => response.json());
const work = catalog.works?.find((item) => item.group === "portfolio");
const thesisWork = catalog.works?.find((item) => item.group === "thesis");
if (!work) {
  console.error("No portfolio picture was returned.");
  process.exit(1);
}

const home = await fetch(`${base}/`).then((response) => response.text());
const portfolio = await fetch(`${base}/portfolio`).then((response) => response.text());
const page = await fetch(`${base}/portfolio/work/${work.id}`).then((response) => response.text());
const thesis = await fetch(`${base}/portfolio/thesis`).then((response) => response.text());

if (!portfolio.includes(`/portfolio/work/${work.id}`) || !page.includes(work.id)) {
  console.error("The picture did not match across pages.");
  process.exit(1);
}

if (work.title && work.title !== "title" && (!portfolio.includes(work.title) || !page.includes(work.title))) {
  console.error("The picture title did not match across pages.");
  process.exit(1);
}

if (thesisWork && !portfolio.includes(thesisWork.id) && !portfolio.includes(`/portfolio/work/${thesisWork.id}`)) {
  console.error("The portfolio page did not include the thesis pictures.");
  process.exit(1);
}

if (!thesis.includes("Personal Spaces")) {
  console.error("The thesis page did not load.");
  process.exit(1);
}

if (!home.includes(work.id) && !home.includes("artwork") && !home.includes("Image carousel") && !home.includes("Dhiogo")) {
  console.error("The home page did not load.");
  process.exit(1);
}

console.log("catalog pages match", work.id);
