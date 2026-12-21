import { isSitePath, isStoredPage } from "@/backend/pages";
import { canPublish, getSupabase } from "@/backend/supabase";

/**
 * The menu order lives in menu_items.
 * The editor reads it to add pages and reorder the menu.
 */

export type MenuItem = {
  path: string;
  label: string;
  parent: string | null;
  visible: boolean;
};

export const menuPath = "/__menu";

export const builtInPaths = new Set([
  "/",
  "/about",
  "/inquiries",
  "/portfolio",
  "/portfolio/thesis",
]);

export const defaultMenu: MenuItem[] = [
  { path: "/", label: "Home", parent: null, visible: true },
  { path: "/about", label: "About", parent: null, visible: true },
  { path: "/inquiries", label: "Inquiries", parent: null, visible: true },
  { path: "/portfolio", label: "Portfolio", parent: null, visible: true },
  { path: "/portfolio/thesis", label: "Thesis", parent: "/portfolio", visible: true },
];

const reserved = new Set(["api", "puck", "settings", "edit", "artwork", "__menu"]);

function readMenuItem(value: unknown): MenuItem | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<MenuItem>;
  if (typeof item.path !== "string" || typeof item.label !== "string" || item.label.trim().length === 0) {
    return null;
  }

  if (!(item.parent === null || typeof item.parent === "string")) {
    return null;
  }

  return {
    path: item.path,
    label: item.label.trim(),
    parent: item.parent,
    visible: item.visible !== false,
  };
}

/** Addresses the editor may create. Built-in pages are included. Artwork picture pages are not. */
export function isEditablePath(path: string) {
  if (path === "/" || isSitePath(path)) {
    return true;
  }

  if (!path.startsWith("/") || path.includes("..") || path.includes("//") || path.length > 80) {
    return false;
  }

  const parts = path.slice(1).split("/");
  if (parts.length < 1 || parts.length > 2) {
    return false;
  }

  if (parts.some((part) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(part))) {
    return false;
  }

  if (reserved.has(parts[0])) {
    return false;
  }

  if (parts[0] === "portfolio" && parts[1] === "work") {
    return false;
  }

  return true;
}

export function slugFromLabel(label: string) {
  const slug = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return slug ? `/${slug}` : "";
}

function withBuiltIns(items: MenuItem[]) {
  const seen = new Set(items.map((item) => item.path));
  const next = [...items];

  for (const item of defaultMenu) {
    if (!seen.has(item.path)) {
      next.push(item);
    }
  }

  return next.filter((item) => isEditablePath(item.path) && item.label.trim().length > 0);
}

export async function loadMenu(): Promise<MenuItem[]> {
  const supabase = getSupabase();
  if (!supabase) {
    return defaultMenu;
  }

  const table = await supabase.from("menu_items").select("path, label, parent, sort_order, visible").order("sort_order", { ascending: true });
  if (table.error || !table.data) {
    return defaultMenu;
  }
  if (table.data.length === 0) {
    await saveMenuRows(defaultMenu);
    return defaultMenu;
  }

  return withBuiltIns(table.data.flatMap((item) => {
    const next = readMenuItem(item);
    return next ? [next] : [];
  }));
}

async function saveMenuRows(items: MenuItem[]) {
  const supabase = getSupabase();
  if (!supabase) return false;
  const saved = await supabase.from("menu_items").upsert(
    items.map((item, index) => ({
      path: item.path,
      label: item.label,
      parent: item.parent,
      sort_order: index,
      visible: item.visible,
    })),
  );
  if (saved.error) return false;
  const kept = new Set(items.map((item) => item.path));
  const existing = await supabase.from("menu_items").select("path");
  const removed = (existing.data ?? []).map((row) => row.path as string).filter((path) => !kept.has(path));
  if (removed.length > 0) await supabase.from("menu_items").delete().in("path", removed);
  return true;
}

export async function saveMenu(items: MenuItem[]) {
  if (!canPublish()) {
    return { ok: false as const, error: "Supabase is not configured." };
  }

  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false as const, error: "Supabase is not configured." };
  }

  const clean = withBuiltIns(items.flatMap((item) => {
    const next = readMenuItem(item);
    return next ? [next] : [];
  }));
  const saved = await saveMenuRows(clean);
  if (!saved) {
    return {
      ok: false as const,
      error: "Supabase could not save the menu.",
    };
  }
  return { ok: true as const, items: clean };
}

export async function createPage(label: string) {
  const name = label.trim();
  const path = slugFromLabel(name);

  if (!name || !isEditablePath(path) || isSitePath(path) || builtInPaths.has(path)) {
    return { ok: false as const, status: 400, error: "Choose a different page name." };
  }

  const supabase = getSupabase();
  if (!supabase || !canPublish()) {
    return { ok: false as const, status: 503, error: "Supabase is not configured." };
  }

  const existing = await supabase.from("pages").select("path").eq("path", path).maybeSingle();
  if (existing.data) {
    return { ok: false as const, status: 400, error: "A page with that name already exists." };
  }

  const starter = {
    root: { props: { title: name } },
    content: [
      {
        type: "TextBlock",
        props: {
          id: `${path.slice(1).replace(/\//g, "-")}-heading`,
          heading: name,
          level: "page",
          body: "",
        },
      },
    ],
  };

  if (!isStoredPage(starter)) {
    return { ok: false as const, status: 400, error: "That page could not be created." };
  }

  const inserted = await supabase.from("pages").insert({
    path,
    data: starter,
    updated_at: new Date().toISOString(),
  });

  if (inserted.error) {
    return { ok: false as const, status: 500, error: "Supabase could not create that page." };
  }

  const menu = await loadMenu();
  const saved = await saveMenu([...menu, { path, label: name, parent: null, visible: true }]);
  if (!saved.ok) {
    return { ok: false as const, status: 500, error: saved.error };
  }

  return { ok: true as const, path };
}

export async function deletePage(path: string) {
  if (builtInPaths.has(path) || !isEditablePath(path)) {
    return { ok: false as const, status: 400, error: "That page stays on the site." };
  }

  const supabase = getSupabase();
  if (!supabase || !canPublish()) {
    return { ok: false as const, status: 503, error: "Supabase is not configured." };
  }

  const removed = await supabase.from("pages").delete().eq("path", path);
  if (removed.error) {
    return { ok: false as const, status: 500, error: "Supabase could not remove that page." };
  }

  const menu = (await loadMenu()).filter((item) => item.path !== path && item.parent !== path);
  const saved = await saveMenu(menu);
  if (!saved.ok) {
    return { ok: false as const, status: 500, error: saved.error };
  }

  return { ok: true as const };
}
