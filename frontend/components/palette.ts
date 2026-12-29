/** Named site colors. The hex values live in app/globals.css. Saved looks may store a name or a custom hex. */

const paletteNames = ["background", "foreground", "muted", "line", "accent", "panel", "white", "black"] as const;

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

function isPaletteName(value: string): value is PaletteName {
  return (paletteNames as readonly string[]).includes(value);
}

export function isPaint(value: string) {
  return isPaletteName(value) || /^#[0-9a-fA-F]{6}$/.test(value);
}

/** CSS paint for a saved name or hex. Names stay tied to the stylesheet. */
export function cssPaint(value: string, fallback = "var(--line)") {
  if (isPaletteName(value)) return `var(--${value})`;
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
  return fallback;
}

/** Hex the browser is actually painting, for color inputs and inline text. */
export function paintHex(value: string, fallback = "") {
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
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
  if (isPaletteName(value)) return value;
  if (typeof document === "undefined") return "custom";
  const hex = paintHex(value).toLowerCase();
  const match = paletteNames.find((name) => paintHex(name).toLowerCase() === hex);
  return match ?? "custom";
}
