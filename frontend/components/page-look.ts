/** Turns a saved page look into CSS colors and a typeface. */
import type { CSSProperties } from "react";
import type { PageLook } from "@/backend/content-types";
import { fontStacks } from "@/frontend/components/font-stacks";
import { cssPaint, isPaint, remapSavedColor } from "@/frontend/components/palette";

export const defaultLook: PageLook = {
  background: "background",
  foreground: "foreground",
  muted: "line",
  accent: "accent",
  panel: "panel",
  font: "site",
};

function storedColor(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const next = remapSavedColor(value);
  return isPaint(next) ? next : fallback;
}

export function readLook(value: unknown): PageLook | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const look = value as Partial<PageLook>;
  if (typeof look.background !== "string" || !isPaint(remapSavedColor(look.background))) {
    return undefined;
  }

  return {
    background: remapSavedColor(look.background),
    foreground: storedColor(look.foreground, defaultLook.foreground),
    muted: storedColor(look.muted, defaultLook.muted),
    accent: storedColor(look.accent, defaultLook.accent),
    panel: storedColor(look.panel, defaultLook.panel),
    font: look.font === "serif" || look.font === "sans" ? look.font : "site",
  };
}

/** A saved name that matches the variable is left alone, so the stylesheet value still wins. */
function paintOrSkip(stored: string, ownName: string) {
  return stored === ownName ? undefined : cssPaint(stored);
}

/** CSS variables for one page. Headings, frames, and panels read these names. */
export function pageLookProps(look: PageLook | undefined): { className: string; style?: CSSProperties } {
  const stored = readLook(look);
  if (!stored) {
    return { className: "" };
  }

  const background = paintOrSkip(stored.background, "background");
  const foreground = paintOrSkip(stored.foreground, "foreground");
  const heading = stored.muted === "line" ? undefined : cssPaint(stored.muted);
  const accent = paintOrSkip(stored.accent, "accent");
  const panel = paintOrSkip(stored.panel, "panel");

  const style: CSSProperties & Record<string, string> = {};
  if (background) {
    style.background = background;
    style["--background"] = background;
    style["--ink"] = background;
  }
  if (foreground) {
    style.color = foreground;
    style["--foreground"] = foreground;
  }
  if (heading) {
    style["--muted"] = heading;
    style["--line"] = heading;
  }
  if (accent) style["--accent"] = accent;
  if (panel) {
    style["--panel"] = panel;
    style["--card"] = panel;
  }

  if (stored.font === "serif") {
    style.fontFamily = fontStacks.Georgia;
  }

  if (stored.font === "sans") {
    style.fontFamily = "system-ui, sans-serif";
  }

  return {
    className: stored.font === "site" ? "" : "page-look-custom",
    style: Object.keys(style).length ? style : undefined,
  };
}
