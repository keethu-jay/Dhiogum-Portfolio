"use client";

/** Editor fields for a page's colors and font. */
import type { PageLook } from "@/backend/content-types";
import { defaultLook } from "@/frontend/components/page-look";
import { fontStacks } from "@/frontend/components/font-stacks";
import { PaletteField } from "@/frontend/components/palette-field";

const colors: { key: Exclude<keyof PageLook, "font">; label: string }[] = [
  { key: "background", label: "Page background" },
  { key: "muted", label: "Heading text color" },
  { key: "foreground", label: "Body text color" },
  { key: "accent", label: "Button color" },
  { key: "panel", label: "Panel color" },
];

/** Color and font controls for the page being edited. */
export function PageLookField({
  value,
  onChange,
  layout = "stack",
}: {
  value?: PageLook;
  onChange: (value: PageLook) => void;
  layout?: "stack" | "row";
}) {
  const look = { ...defaultLook, ...value };

  function setColor(key: Exclude<keyof PageLook, "font">, next: string) {
    onChange({ ...look, [key]: next });
  }

  return (
    <div className={layout === "row" ? "flex flex-wrap items-center gap-3" : "flex flex-col gap-3"}>
      {colors.map((item) => (
        <PaletteField key={item.key} label={item.label} value={look[item.key]} onChange={(next) => setColor(item.key, next)} />
      ))}
      <label className="flex items-center justify-between gap-2 text-sm">
        Typeface
        <select
          value={look.font}
          onChange={(event) => onChange({ ...look, font: event.target.value as PageLook["font"] })}
          className="rounded-full border border-[#d7d7d7] bg-white px-3 py-1"
        >
          <option value="site" style={{ fontFamily: fontStacks["Clash Display"] }}>
            Clash Display, Space Grotesk
          </option>
          <option value="serif" style={{ fontFamily: fontStacks.Georgia }}>
            Georgia
          </option>
          <option value="sans" style={{ fontFamily: "system-ui, sans-serif" }}>
            system-ui
          </option>
        </select>
      </label>
    </div>
  );
}
