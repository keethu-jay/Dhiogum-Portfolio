"use client";

import { useEffect, useState } from "react";
import type { PageLook } from "@/backend/content-types";
import { defaultLook } from "@/frontend/components/page-look";

const colors: { key: Exclude<keyof PageLook, "font">; label: string }[] = [
  { key: "background", label: "Page background" },
  { key: "muted", label: "Heading text color" },
  { key: "foreground", label: "Body text color" },
  { key: "accent", label: "Button color" },
  { key: "panel", label: "Panel color" },
];

function HexField({ value, label, onChange }: { value: string; label: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(draft) ? draft : value}
          onChange={(event) => {
            setDraft(event.target.value);
            onChange(event.target.value);
          }}
          aria-label={label}
          className="h-8 w-8 cursor-pointer rounded-full border border-[#d7d7d7] bg-transparent p-0"
        />
        <input
          value={draft}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            if (/^#[0-9a-fA-F]{6}$/.test(next)) onChange(next);
          }}
          className="w-24 rounded-full border border-[#d7d7d7] px-2 py-1 font-mono"
          aria-label={`${label} hex`}
        />
      </span>
    </label>
  );
}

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
        <HexField key={item.key} label={item.label} value={look[item.key]} onChange={(next) => setColor(item.key, next)} />
      ))}
      <label className="flex items-center justify-between gap-2 text-sm">
        Typeface
        <select
          value={look.font}
          onChange={(event) => onChange({ ...look, font: event.target.value as PageLook["font"] })}
          className="rounded-full border border-[#d7d7d7] bg-white px-3 py-1"
        >
          <option value="site" style={{ fontFamily: "var(--font-clash-display), sans-serif" }}>
            Clash Display, Space Grotesk
          </option>
          <option value="serif" style={{ fontFamily: "Georgia, 'Palatino Linotype', Palatino, serif" }}>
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
