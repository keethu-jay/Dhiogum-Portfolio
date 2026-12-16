import type { CSSProperties } from "react";
import type { PageLook } from "@/backend/content-types";

export const defaultLook: PageLook = {
  background: "#150c0c",
  foreground: "#faf7f2",
  muted: "#c9864a",
  accent: "#a8380f",
  panel: "#5c1f10",
  font: "site",
};

export function readLook(value: unknown): PageLook | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const look = value as Partial<PageLook>;
  if (typeof look.background !== "string" || !/^#[0-9a-fA-F]{6}$/.test(look.background)) {
    return undefined;
  }

  const color = (input: unknown, fallback: string) =>
    typeof input === "string" && /^#[0-9a-fA-F]{6}$/.test(input) ? input : fallback;

  return {
    background: look.background,
    foreground: color(look.foreground, defaultLook.foreground),
    muted: color(look.muted, defaultLook.muted),
    accent: color(look.accent, defaultLook.accent),
    panel: color(look.panel, defaultLook.panel),
    font: look.font === "serif" || look.font === "sans" ? look.font : "site",
  };
}

/** CSS variables for one page. Headings, frames, and panels read these names. */
export function pageLookProps(look: PageLook | undefined): { className: string; style?: CSSProperties } {
  const stored = readLook(look);
  if (!stored) {
    return { className: "" };
  }

  const style: CSSProperties & Record<string, string> = {
    background: stored.background,
    color: stored.foreground,
    "--background": stored.background,
    "--foreground": stored.foreground,
    "--muted": stored.muted,
    "--line": stored.muted,
    "--accent": stored.accent,
    "--panel": stored.panel,
    "--card": stored.panel,
  };

  if (stored.font === "serif") {
    style.fontFamily = "Georgia, 'Palatino Linotype', Palatino, serif";
  }

  if (stored.font === "sans") {
    style.fontFamily = "system-ui, sans-serif";
  }

  return {
    className: stored.font === "site" ? "" : "page-look-custom",
    style,
  };
}
