/** One picture with no details stays blank in public. One picture with all three shows them. Restores both rows. */

const base = process.env.SITE_URL ?? "http://localhost:3000";
const password = process.env.EDITOR_PASSWORD ?? "ThanksKeethu!123";

async function api(path, options = {}) {
  const response = await fetch(`${base}${path}`, options);
  const body = await response.json().catch(() => null);
  return { response, body };
}

const login = await api("/api/edit-login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
const cookie = login.response.headers.getSetCookie?.().find((item) => item.startsWith("dhiogo_edit="))?.split(";")[0]
  ?? (login.response.headers.get("set-cookie") ?? "").split(";")[0];
if (!login.response.ok || !cookie) {
  console.error("Could not sign in to edit.");
  process.exit(1);
}

const catalog = await api("/api/artwork");
const blank = catalog.body.works.find((item) => item.group === "portfolio");
const filled = catalog.body.works.find((item) => item.id !== blank.id);
if (!blank || !filled) {
  console.error("Need two pictures for the placeholder test.");
  process.exit(1);
}

const saved = [blank, filled].map((item) => ({ id: item.id, title: item.title, medium: item.medium, year: item.year }));

async function patch(item) {
  const result = await api("/api/artwork", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(item),
  });
  if (!result.response.ok) throw new Error(result.body?.error || "Could not save picture details.");
}

try {
  await patch({ id: blank.id, title: "", medium: "", year: "" });
  await patch({ id: filled.id, title: "Harbor study", medium: "Oil on canvas", year: "2024" });

  const pages = await Promise.all([
    fetch(`${base}/`).then((response) => response.text()),
    fetch(`${base}/portfolio`).then((response) => response.text()),
    fetch(`${base}/portfolio/work/${blank.id}`).then((response) => response.text()),
    fetch(`${base}/portfolio/work/${filled.id}`).then((response) => response.text()),
    fetch(`${base}/portfolio/thesis`).then((response) => response.text()),
  ]);

  const blankPage = pages[2];
  if (blankPage.includes(">title<") || blankPage.includes(">medium<") || blankPage.includes(">year<")) {
    throw new Error("A picture with no details still showed a placeholder word.");
  }
  if (!blankPage.includes("Artwork")) {
    throw new Error("A picture with no details did not fall back to Artwork.");
  }

  const filledPage = pages[3];
  if (!filledPage.includes("Harbor study") || !filledPage.includes("Oil on canvas") || !filledPage.includes("2024")) {
    throw new Error("A picture with all three details did not show them.");
  }
  if (!pages[1].includes("Harbor study")) {
    throw new Error("The portfolio page did not show the filled title.");
  }

  console.log("placeholder pictures stay blank and filled details show");
} finally {
  for (const item of saved) await patch(item);
}
