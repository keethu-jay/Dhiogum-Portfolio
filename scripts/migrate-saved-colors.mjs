import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

/**
 * One-time rewrite of saved colors.
 * Old hex values become the new palette hex values. Other colors stay as they are.
 * Pass --dry-run to print the changes without writing.
 * A backup of the current rows is written before any update.
 * Do not run this until the owner asks.
 */

const dryRun = process.argv.includes("--dry-run");

const nextHex = {
  "#150c0c": "#250D00",
  "#faf7f2": "#EBEFEE",
  "#c9864a": "#C8906D",
  "#a8380f": "#BB6C43",
  "#5c1f10": "#3D240E",
};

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

function rewrite(value, path, changes) {
  if (typeof value === "string") {
    const mapped = nextHex[value.trim().toLowerCase()];
    if (mapped && value.trim().toLowerCase() !== mapped.toLowerCase()) {
      changes.push({ path, from: value, to: mapped });
      return mapped;
    }
    let next = value;
    for (const [from, to] of Object.entries(nextHex)) {
      next = next.replace(new RegExp(from, "ig"), to);
    }
    if (next !== value) changes.push({ path, from: value, to: next });
    return next;
  }
  if (Array.isArray(value)) return value.map((item, index) => rewrite(item, `${path}[${index}]`, changes));
  if (value && typeof value === "object") {
    const next = {};
    for (const [key, item] of Object.entries(value)) {
      next[key] = rewrite(item, path ? `${path}.${key}` : key, changes);
    }
    return next;
  }
  return value;
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const secret = process.env.SUPABASE_SECRET_KEY?.trim();
if (!url || !secret) {
  console.error("Supabase is not configured.");
  process.exit(1);
}

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

const pages = await supabase.from("pages").select("path, data");
if (pages.error) {
  console.error("Could not read pages.");
  process.exit(1);
}

const artworks = await supabase.from("artworks").select("id, album");
if (artworks.error) {
  console.error("Could not read artworks.");
  process.exit(1);
}

const pageChanges = [];
const nextPages = (pages.data ?? []).map((row) => {
  const changes = [];
  const data = rewrite(row.data, row.path, changes);
  if (changes.length) pageChanges.push({ path: row.path, changes, data });
  return { path: row.path, data, changes };
});

const artworkChanges = [];
const nextArtworks = (artworks.data ?? []).map((row) => {
  const changes = [];
  const album = rewrite(row.album, row.id, changes);
  if (changes.length) artworkChanges.push({ id: row.id, changes, album });
  return { id: row.id, album, changes };
});

console.log(dryRun ? "Dry run. Nothing will be written." : "Writing saved colors.");
for (const row of pageChanges) {
  for (const change of row.changes) console.log(`${change.path}: ${change.from} -> ${change.to}`);
}
for (const row of artworkChanges) {
  for (const change of row.changes) console.log(`${change.path}: ${change.from} -> ${change.to}`);
}
if (pageChanges.length === 0 && artworkChanges.length === 0) {
  console.log("No saved colors need to change.");
}

if (dryRun) process.exit(0);

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupName = `saved-colors-backup-${stamp}.json`;
writeFileSync(
  resolve(backupName),
  JSON.stringify({ pages: pages.data ?? [], artworks: artworks.data ?? [] }, null, 2),
);
console.log(`Backup written to ${backupName}`);

for (const row of nextPages) {
  if (row.changes.length === 0) continue;
  const saved = await supabase.from("pages").update({ data: row.data }).eq("path", row.path);
  if (saved.error) {
    console.error(`Could not update page ${row.path}.`);
    process.exit(1);
  }
}

for (const row of nextArtworks) {
  if (row.changes.length === 0) continue;
  const saved = await supabase.from("artworks").update({ album: row.album }).eq("id", row.id);
  if (saved.error) {
    console.error(`Could not update artwork ${row.id}.`);
    process.exit(1);
  }
}

console.log("Saved colors updated.");
