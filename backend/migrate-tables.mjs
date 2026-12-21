import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

/** Copies the current Storage files into the tables. Old files stay in place. */

function loadEnv() {
  const text = readFileSync(resolve(".env"), "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cut = trimmed.indexOf("=");
    if (cut < 1) continue;
    const key = trimmed.slice(0, cut);
    const value = trimmed.slice(cut + 1);
    if (!process.env[key]) process.env[key] = value;
  }
}

function safeError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/postgresql:\/\/\S+/g, "database").replace(/password=\S+/gi, "password");
}

async function downloadJson(supabase, bucket, file) {
  const downloaded = await supabase.storage.from(bucket).download(file);
  if (downloaded.error) return null;
  try {
    return JSON.parse(await downloaded.data.text());
  } catch {
    return null;
  }
}

const portfolio = [
  ["window", 1600, 771],
  ["two-figures", 1591, 3588],
  ["portrait", 1600, 1914],
  ["fruit", 1600, 1432],
  ["toaster", 1600, 1285],
  ["blocks", 1600, 1414],
  ["pipes", 1600, 1317],
  ["panda", 1600, 2000],
  ["forms", 1600, 1210],
  ["flowers", 1600, 2076],
  ["gallery", 1600, 1317],
  ["trees", 1600, 2156],
  ["snow", 1600, 1251],
  ["hills", 1546, 1100],
  ["bridge", 1600, 1140],
  ["onions", 1600, 1972],
  ["corridor", 750, 498],
  ["elephant", 1600, 2133],
];

const thesis = [
  ["table", 1600, 1264],
  ["street", 1600, 2063],
  ["elephant-drawing", 1600, 1229],
  ["paper", 1600, 1229],
  ["rabbit", 1600, 1241],
  ["interior", 1600, 2073],
];

function defaultWorks() {
  return [
    ...portfolio.map(([id, width, height], index) => ({
      id,
      src: `/artwork/${id}.jpg`,
      width,
      height,
      title: "title",
      year: "year",
      medium: "medium",
      group: "portfolio",
      order: index,
    })),
    ...thesis.map(([id, width, height], index) => ({
      id,
      src: `/artwork/${id}.jpg`,
      width,
      height,
      title: "title",
      year: "year",
      medium: "medium",
      group: "thesis",
      order: index,
    })),
  ];
}

function artworkRow(work, index) {
  return {
    id: work.id,
    title: work.title,
    medium: work.medium,
    year: work.year,
    image_url: work.src,
    alt: work.title,
    width: work.width,
    height: work.height,
    crop_x: work.crop?.x ?? null,
    crop_y: work.crop?.y ?? null,
    crop_zoom: work.crop?.zoom ?? null,
    album: work.album ?? null,
    sort_order: typeof work.order === "number" ? work.order : index,
    visible: true,
    picture_group: work.group === "thesis" ? "thesis" : "portfolio",
    home_focal: work.homeFocal === true,
    updated_at: new Date().toISOString(),
  };
}

async function main() {
  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !secret) {
    throw new Error("The database connection is not configured.");
  }

  const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const ready = await supabase.from("artworks").select("id", { count: "exact", head: true });
  if (ready.error) {
    throw new Error("Run backend/database.sql in the Supabase SQL editor first.");
  }

  const artworks = await supabase.from("artworks").select("id", { count: "exact", head: true });
  if (artworks.error) throw new Error(artworks.error.message);
  if ((artworks.count ?? 0) === 0) {
    const stored = await downloadJson(supabase, "artwork", "catalog.json");
    const works = Array.isArray(stored?.works) && stored.works.length > 0 ? stored.works : defaultWorks();
    const inserted = await supabase.from("artworks").insert(works.map(artworkRow));
    if (inserted.error) throw new Error(inserted.error.message);
  }

  const text = await supabase.from("site_text").select("key", { count: "exact", head: true });
  if (text.error) throw new Error(text.error.message);
  if ((text.count ?? 0) === 0) {
    const copy = (await downloadJson(supabase, "site", "copy.json")) ?? {};
    const defaults = {
      name: "Dhiogo Machado",
      menuLabel: "Menu",
      contactTitle: "Contact",
      email: "dhiogoceramics@gmail.com",
      instagram: "dhiogum_arts",
      inquiryName: "Name",
      inquiryEmail: "Email",
      inquiryMessage: "Message",
      inquiryPictures: "Pictures",
      inquiryPicturesNote: "Up to 3 pictures, each smaller than 2 MB.",
      inquirySubmit: "Submit",
      inquirySent: "Sent.",
      inquiryFailed: "The message could not be sent.",
      back: "Back",
      thesisKicker: "THESIS",
      thesisTitle: "Personal Spaces",
      aboutPhotoAlt: "Dhiogo Machado",
    };
    const rows = Object.entries({ ...defaults, ...copy }).flatMap(([key, value]) => {
      if (typeof value === "string") return [{ key, value }];
      if (value && typeof value === "object") return [{ key, value: JSON.stringify(value) }];
      return [];
    });
    const inserted = await supabase.from("site_text").upsert(rows);
    if (inserted.error) throw new Error(inserted.error.message);
  }

  const images = await supabase.from("site_images").select("key", { count: "exact", head: true });
  if (images.error) throw new Error(images.error.message);
  if ((images.count ?? 0) === 0) {
    const inserted = await supabase.from("site_images").insert([
      { key: "header-vases", image_url: "/header-vases.png", alt: "" },
      { key: "about-portrait", image_url: "/about-portrait.jpg", alt: "Dhiogo Machado" },
    ]);
    if (inserted.error) throw new Error(inserted.error.message);
  }

  const menu = await supabase.from("menu_items").select("path", { count: "exact", head: true });
  if (menu.error) throw new Error(menu.error.message);
  if ((menu.count ?? 0) === 0) {
    const saved = await supabase.from("pages").select("data").eq("path", "/__menu").maybeSingle();
    const items = Array.isArray(saved.data?.data?.items)
      ? saved.data.data.items
      : [
          { path: "/", label: "Home", parent: null, visible: true },
          { path: "/about", label: "About", parent: null, visible: true },
          { path: "/inquiries", label: "Inquiries", parent: null, visible: true },
          { path: "/portfolio", label: "Portfolio", parent: null, visible: true },
          { path: "/portfolio/thesis", label: "Thesis", parent: "/portfolio", visible: true },
        ];
    const inserted = await supabase.from("menu_items").insert(
      items.map((item, index) => ({
        path: item.path,
        label: item.label,
        parent: item.parent ?? null,
        sort_order: index,
        visible: item.visible !== false,
      })),
    );
    if (inserted.error) throw new Error(inserted.error.message);
  }

  const inquiries = await supabase.from("inquiries").select("id", { count: "exact", head: true });
  if (inquiries.error) throw new Error(inquiries.error.message);
  if ((inquiries.count ?? 0) === 0) {
    const stored = await downloadJson(supabase, "site", "inquiries.json");
    const items = Array.isArray(stored?.items) ? stored.items : [];
    if (items.length > 0) {
      const inserted = await supabase.from("inquiries").insert(
        items.map((item) => ({
          id: item.id,
          name: item.name,
          email: item.email,
          message: item.message,
          created_at: item.createdAt,
          files: Array.isArray(item.files) ? item.files : [],
          answers: {},
        })),
      );
      if (inserted.error) throw new Error(inserted.error.message);
    }
  }

  const mail = await downloadJson(supabase, "site", "inquiry-mail.json");
  await supabase.from("site_settings").upsert({ key: "mailMode", value: mail?.mode === "notice" ? "notice" : "full" });

  const access = await supabase.from("editor_access").select("id").eq("id", 1).maybeSingle();
  if (!access.data) {
    const stored = await downloadJson(supabase, "editor-access", "password.json");
    if (stored?.password_hash) {
      const saved = await supabase.from("editor_access").upsert({
        id: 1,
        password_hash: stored.password_hash,
        token_version: Number(stored.token_version) || 1,
        updated_at: new Date().toISOString(),
      });
      if (saved.error) throw new Error(saved.error.message);
    }
  }

  const visits = await supabase.from("visit_counts").select("key", { count: "exact", head: true });
  if ((visits.count ?? 0) === 0) {
    const log = await downloadJson(supabase, "site", "viewers.json");
    const rows = [{ key: "total", count: Number(log?.count) || 0 }];
    for (const [day, count] of Object.entries(log?.days ?? {})) rows.push({ key: `day:${day}`, count: Number(count) || 0 });
    for (const [page, count] of Object.entries(log?.pages ?? {})) rows.push({ key: `page:${page}`, count: Number(count) || 0 });
    const inserted = await supabase.from("visit_counts").upsert(rows);
    if (inserted.error) throw new Error(inserted.error.message);
  }

  console.log("Tables are ready. The old Storage files were left in place.");
}

main().catch((error) => {
  console.error(safeError(error));
  process.exit(1);
});
