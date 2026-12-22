/** Thesis page is a grid of thesis pictures, and a direct picture link still loads the page. */

const base = process.env.SITE_URL ?? "http://localhost:3000";
const catalog = await fetch(`${base}/api/artwork`).then((response) => response.json());
const thesisWorks = (catalog.works ?? []).filter((item) => item.group === "thesis");
if (thesisWorks.length === 0) {
  console.error("No thesis pictures were returned.");
  process.exit(1);
}

const thesis = await fetch(`${base}/portfolio/thesis`).then((response) => response.text());
if (!thesis.includes("data-thesis-grid")) {
  console.error("The thesis page did not draw the picture grid.");
  process.exit(1);
}

for (const work of thesisWorks) {
  if (!thesis.includes(work.id) && !thesis.includes(work.src) && !thesis.includes(work.title)) {
    console.error(`The thesis grid did not include ${work.id}.`);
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

console.log("thesis grid", thesisWorks.length);
