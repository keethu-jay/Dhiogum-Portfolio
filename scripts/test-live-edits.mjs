import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

/**
 * Production check: an edit shows on the public site with no redeploy.
 * Every change is restored afterward. A new request with no cookies reads the public pages.
 */

for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const cut = line.indexOf("=");
  if (cut < 1 || line.startsWith("#")) continue;
  const key = line.slice(0, cut).trim();
  const value = line.slice(cut + 1).trim();
  if (key && process.env[key] === undefined) process.env[key] = value;
}

const base = process.env.SITE_URL ?? "http://localhost:3001";
const password = process.env.EDITOR_PASSWORD ?? "ThanksKeethu!123";
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
const stamp = Date.now().toString(36);
const titleStamp = `live-title-${stamp}`;
const paraStamp = `live-para-${stamp}`;
const menuStamp = `live-menu-${stamp}`;
const formStamp = `live-form-${stamp}`;

async function api(path, options = {}) {
  const response = await fetch(`${base}${path}`, options);
  const body = await response.json().catch(() => null);
  return { response, body };
}

async function publicHtml(path) {
  const response = await fetch(`${base}${path}`, { headers: { cookie: "" }, cache: "no-store" });
  return { response, html: await response.text() };
}

function cookieFrom(response) {
  return response.headers.getSetCookie?.().find((item) => item.startsWith("dhiogo_edit="))?.split(";")[0]
    ?? (response.headers.get("set-cookie") ?? "").split(";")[0];
}

const login = await api("/api/edit-login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
const cookie = cookieFrom(login.response);
if (!login.response.ok || !cookie) {
  console.error("Could not sign in to edit.");
  process.exit(1);
}

const auth = { cookie, "Content-Type": "application/json" };
const catalog = await api("/api/artwork");
const work = catalog.body.works.find((item) => item.group === "thesis") ?? catalog.body.works[0];
const menu = await api("/api/menu");
const copy = await api("/api/site-copy");
const about = await supabase.from("pages").select("data").eq("path", "/about").maybeSingle();
if (!work || !menu.body?.items || !copy.body || !about.data?.data) {
  console.error("Could not read the current site data.");
  process.exit(1);
}

const savedWork = { id: work.id, title: work.title, medium: work.medium, year: work.year };
const savedMenu = menu.body.items;
const savedCopy = copy.body;
const savedAbout = about.data.data;
let addedId = "";

async function restore() {
  await api("/api/artwork", { method: "PATCH", headers: auth, body: JSON.stringify(savedWork) });
  await api("/api/menu", { method: "POST", headers: auth, body: JSON.stringify({ items: savedMenu }) });
  await api("/api/site-copy", { method: "POST", headers: auth, body: JSON.stringify(savedCopy) });
  await api("/api/publish", { method: "POST", headers: auth, body: JSON.stringify({ path: "/about", data: savedAbout }) });
  if (addedId) {
    await api("/api/artwork", { method: "DELETE", headers: auth, body: JSON.stringify({ id: addedId }) });
  }
}

try {
  const titled = await api("/api/artwork", {
    method: "PATCH",
    headers: auth,
    body: JSON.stringify({ id: work.id, title: titleStamp, medium: work.medium, year: work.year }),
  });
  if (!titled.response.ok) throw new Error("The title could not be saved.");

  const aboutNext = structuredClone(savedAbout);
  const block = aboutNext.content.find((item) => item.type === "TextBlock");
  if (!block) throw new Error("The About page has no paragraph to edit.");
  block.props.body = `${paraStamp} ${block.props.body}`;
  const published = await api("/api/publish", {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ path: "/about", data: aboutNext }),
  });
  if (!published.response.ok) throw new Error("The paragraph could not be saved.");

  const renamed = savedMenu.map((item) => (item.path === "/about" ? { ...item, label: menuStamp } : item));
  const menuSaved = await api("/api/menu", { method: "POST", headers: auth, body: JSON.stringify({ items: renamed }) });
  if (!menuSaved.response.ok) throw new Error("The menu name could not be saved.");

  const copySaved = await api("/api/site-copy", {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ ...savedCopy, inquiryName: formStamp }),
  });
  if (!copySaved.response.ok) throw new Error("The form label could not be saved.");

  const source = await fetch(work.src);
  if (!source.ok) throw new Error("The current picture file could not be read.");
  const bytes = Buffer.from(await source.arrayBuffer());
  const type = source.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  const addBody = new FormData();
  addBody.set("file", new File([bytes], `live-${stamp}.jpg`, { type }));
  addBody.set("width", String(work.width || 1));
  addBody.set("height", String(work.height || 1));
  const added = await fetch(`${base}/api/artwork`, { method: "POST", headers: { cookie }, body: addBody });
  const addedBody = await added.json().catch(() => null);
  const created = addedBody?.works?.find((item) => !catalog.body.works.some((workItem) => workItem.id === item.id));
  if (!added.ok || !created) throw new Error(addedBody?.error || "A picture could not be added.");
  addedId = created.id;

  const replaceBody = new FormData();
  replaceBody.set("file", new File([bytes], `live-${stamp}-replaced.jpg`, { type }));
  replaceBody.set("width", String(work.width || 1));
  replaceBody.set("height", String(work.height || 1));
  replaceBody.set("replaceId", addedId);
  const replaced = await fetch(`${base}/api/artwork`, { method: "POST", headers: { cookie }, body: replaceBody });
  const replacedBody = await replaced.json().catch(() => null);
  const replacedWork = replacedBody?.works?.find((item) => item.id === addedId);
  if (!replaced.ok || !replacedWork || replacedWork.src === created.src) {
    throw new Error(replacedBody?.error || "The picture could not be replaced.");
  }

  const pages = {
    home: await publicHtml("/"),
    portfolio: await publicHtml("/portfolio"),
    thesis: await publicHtml("/portfolio/thesis"),
    about: await publicHtml("/about"),
    inquiries: await publicHtml("/inquiries"),
    picture: await publicHtml(`/portfolio/work/${work.id}`),
    added: await publicHtml(`/portfolio/work/${addedId}`),
  };

  for (const [name, page] of Object.entries(pages)) {
    const cache = page.response.headers.get("cache-control") || "";
    if (!/no-store|no-cache/.test(cache)) {
      throw new Error(`The ${name} page cache header was ${cache || "missing"}.`);
    }
  }

  if (!pages.home.html.includes(titleStamp) || !pages.portfolio.html.includes(titleStamp) || !pages.thesis.html.includes(titleStamp) || !pages.picture.html.includes(titleStamp)) {
    throw new Error("The new title did not show on the public pages.");
  }
  if (!pages.about.html.includes(paraStamp)) throw new Error("The new paragraph did not show on About.");
  if (!pages.home.html.includes(menuStamp) || !pages.about.html.includes(menuStamp) || !pages.portfolio.html.includes(menuStamp)) {
    throw new Error("The new menu name did not show.");
  }
  if (!pages.inquiries.html.includes(formStamp)) throw new Error("The new form label did not show.");
  if (!pages.portfolio.html.includes(addedId) || !pages.added.html.includes(replacedWork.src)) {
    throw new Error("The replaced picture did not show on the public pages.");
  }

  const removed = await api("/api/artwork", { method: "DELETE", headers: auth, body: JSON.stringify({ id: addedId }) });
  if (!removed.response.ok) throw new Error("The picture could not be deleted.");
  addedId = "";
  const afterDelete = await publicHtml("/portfolio");
  if (afterDelete.html.includes(created.id)) throw new Error("The deleted picture was still on the public portfolio.");

  console.log("live edits showed without a redeploy");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await restore();
}
