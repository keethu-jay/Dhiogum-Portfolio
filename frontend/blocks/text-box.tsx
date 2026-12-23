"use client";

/** A free text box the editor can drag, resize, and fill. */
import { useState } from "react";
import type { TextBoxProps } from "@/backend/content-types";
import { plainToInline } from "@/frontend/blocks/rich-text";
import { EditableWords, InlineRoot } from "@/frontend/components/inline-text";
import { cssPaint, isPaint, paintHex } from "@/frontend/components/palette";
import { PaletteField } from "@/frontend/components/palette-field";
import { BoxFrame } from "@/frontend/editor/box-frame";

function fillOf(value: string) {
  return isPaint(value) ? value : "";
}

function inkFor(fill: string) {
  const lightNames = new Set(["foreground", "muted", "line", "white"]);
  if (lightNames.has(fill)) return "var(--ink)";
  if (fill === "background" || fill === "panel" || fill === "accent" || fill === "black") return "var(--foreground)";
  const hex = /^#[0-9a-fA-F]{6}$/.test(fill) ? fill : paintHex(fill, "");
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return "var(--foreground)";
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "var(--ink)" : "var(--foreground)";
}

/** A text box that can be dragged from its bar, resized from a corner, and given a fill. */
export function TextBox({
  text,
  x,
  y,
  width,
  height,
  background,
  editing,
  selected,
  onSelect,
  onChange,
  onRemove,
}: TextBoxProps & {
  editing?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  onChange?: (patch: Partial<TextBoxProps>) => void;
  onRemove?: () => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const [seen, setSeen] = useState(background);
  if (seen !== background) {
    setSeen(background);
    setTyped(null);
  }
  const chosen = typed ?? background;
  const fill = fillOf(chosen);
  const words = "text-lg leading-8 [&_a]:underline";
  const body = editing && onChange ? (
    <InlineRoot headingSize={32} headingFont="Clash Display" onStyle={() => undefined}>
      <EditableWords as="div" text={text} className={`p-3 ${words}`} onCommit={(value) => onChange({ text: value })} />
    </InlineRoot>
  ) : (
    <div className={`p-3 ${words}`} dangerouslySetInnerHTML={{ __html: plainToInline(text) }} />
  );

  if (!editing || !onChange || !onSelect) {
    return (
      <div
        // Saved x/y are desktop pixels. Below 1024px the boxes stack by position, full width.
        className="absolute z-30 overflow-auto p-3 @max-lg:!static @max-lg:!left-auto @max-lg:!top-auto @max-lg:!h-auto @max-lg:!w-full @max-lg:!overflow-visible"
        style={{
          left: x,
          top: y,
          width,
          height,
          order: Math.round(y) * 100000 + Math.round(x),
          background: fill ? cssPaint(fill) : "transparent",
          color: fill ? inkFor(fill) : undefined,
        }}
        dangerouslySetInnerHTML={{ __html: plainToInline(text) }}
      />
    );
  }

  return (
    <BoxFrame
      placed={{ x, y, width, height }}
      onChange={(next) => onChange(next)}
      selected={Boolean(selected)}
      onSelect={onSelect}
      onRemove={onRemove}
      background={fill ? cssPaint(fill) : "transparent"}
      color={fill ? inkFor(fill) : undefined}
      toolbar={
        <span className="flex items-center gap-1" data-box-control="" onPointerDown={(event) => event.stopPropagation()}>
          {fill ? (
            <PaletteField label="Background" value={fill} onChange={(next) => onChange({ background: next })} />
          ) : (
            <button type="button" className="underline" onClick={() => onChange({ background: "foreground" })}>
              Background
            </button>
          )}
          {fill ? (
            <button
              type="button"
              className="underline"
              onClick={() => {
                setTyped("");
                onChange({ background: "" });
              }}
            >
              None
            </button>
          ) : null}
        </span>
      }
    >
      {body}
    </BoxFrame>
  );
}
