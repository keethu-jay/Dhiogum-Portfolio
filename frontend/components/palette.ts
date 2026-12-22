/** Named site colors. The hex values live in app/globals.css. Saved looks may store a name or a custom hex. */

export const paletteNames = ["background", "foreground", "muted", "line", "accent", "panel", "white", "black"] as const;

export type PaletteName = (typeof paletteNames)[number];

export const paletteChoices: { name: PaletteName; label: string }[] = [
  { name: "background", label: "Background" },
  { name: "foreground", label: "Text" },
  { name: "muted", label: "Caption" },
  { name: "line", label: "Heading" },
  { name: "accent", label: "Button" },
  { name: "panel", label: "Panel" },
  { name: "white", label: "White" },
  { name: "black", label: "Black" },
];

export function isPaletteName(value: string): value is PaletteName {
  return (paletteNames as readonly string[]).includes(value);
}

export function isPaint(value: string) {
  return isPaletteName(value) || /^#[0-9a-fA-F]{6}$/.test(value);
}

/** Old saved hex values map onto the new palette names. Other colors stay as they are. This conversion can be removed after the one-time database migration. */
export function remapSavedColor(value: string) {
  const key = value.trim().toLowerCase();
  if (key === "#150c0c") return "background";
  if (key === "#faf7f2") return "foreground";
  if (key === "#c9864a") return "line";
  if (key === "#a8380f") return "accent";
  if (key === "#5c1f10") return "panel";
  return value;
}

/** CSS paint for a saved name or hex. Names stay tied to the stylesheet. */
export function cssPaint(value: string, fallback = "var(--line)") {
  const next = remapSavedColor(value);
  if (isPaletteName(next)) return `var(--${next})`;
  if (/^#[0-9a-fA-F]{6}$/.test(next)) return next;
  return fallback;
}

/** Hex the browser is actually painting, for color inputs and inline text. */
export function paintHex(value: string, fallback = "") {
  const next = remapSavedColor(value);
  if (/^#[0-9a-fA-F]{6}$/.test(next)) return next;
  if (typeof document === "undefined") return fallback;
  const probe = document.createElement("span");
  probe.style.color = cssPaint(value, fallback);
  document.body.appendChild(probe);
  const painted = getComputedStyle(probe).color;
  probe.remove();
  const rgb = painted.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!rgb) return fallback;
  const part = (channel: string) => Number(channel).toString(16).padStart(2, "0");
  return `#${part(rgb[1] ?? "0")}${part(rgb[2] ?? "0")}${part(rgb[3] ?? "0")}`;
}

export function paletteNameOf(value: string): PaletteName | "custom" {
  const named = remapSavedColor(value);
  if (isPaletteName(named)) return named;
  if (typeof document === "undefined") return "custom";
  const hex = paintHex(named).toLowerCase();
  const match = paletteNames.find((name) => paintHex(name).toLowerCase() === hex);
  return match ?? "custom";
}
