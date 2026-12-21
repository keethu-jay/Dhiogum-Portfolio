"use client";

import { cssPaint, paintHex, paletteChoices, paletteNameOf } from "@/frontend/components/palette";

/** Palette names, plus white, black, and a custom hex. The saved value is the name when one was chosen. */
export function PaletteField({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (value: string) => void;
}) {
  const choice = paletteNameOf(value);
  const hex = paintHex(value);

  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <select
          aria-label={label}
          value={choice}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next === "custom" ? hex : next);
          }}
          className="rounded-full border border-[#d7d7d7] bg-white px-2 py-1"
        >
          {paletteChoices.map((item) => (
            <option key={item.name} value={item.name}>
              {item.label}
            </option>
          ))}
          <option value="custom">Custom</option>
        </select>
        {choice === "custom" ? (
          <input
            type="color"
            aria-label={`${label} custom`}
            value={hex}
            onChange={(event) => onChange(event.target.value)}
            className="h-8 w-8 cursor-pointer rounded-full border border-[#d7d7d7] bg-transparent p-0"
          />
        ) : (
          <span className="h-6 w-6 rounded-full border border-[#d7d7d7]" style={{ background: cssPaint(value) }} />
        )}
      </span>
    </label>
  );
}
