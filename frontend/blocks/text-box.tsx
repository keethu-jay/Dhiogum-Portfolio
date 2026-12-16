"use client";

import { useEffect, useState } from "react";
import type { TextBoxProps } from "@/backend/content-types";
import { plainToInline } from "@/frontend/blocks/rich-text";
import { EditableWords, InlineRoot } from "@/frontend/components/inline-text";
import { BoxFrame } from "@/frontend/editor/box-frame";

function hexColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "";
}

function inkFor(fill: string) {
  const n = Number.parseInt(fill.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#150C0C" : "#FAF7F2";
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
  const [hex, setHex] = useState(background);

  useEffect(() => {
    setHex(background);
  }, [background]);

  const fill = hexColor(hex);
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
        className="absolute z-30 overflow-auto p-3 max-lg:!static max-lg:!left-auto max-lg:!top-auto max-lg:!h-auto max-lg:!w-full max-lg:!overflow-visible"
        style={{
          left: x,
          top: y,
          width,
          height,
          order: Math.round(y) * 100000 + Math.round(x),
          background: hexColor(background) || "transparent",
          color: hexColor(background) ? inkFor(hexColor(background)) : undefined,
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
      background={fill || "transparent"}
      color={fill ? inkFor(fill) : undefined}
      toolbar={
        <label className="flex items-center gap-1" data-box-control="" onPointerDown={(event) => event.stopPropagation()}>
          Background
          <input
            type="color"
            aria-label="Background color"
            value={fill || "#faf7f2"}
            className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            onChange={(event) => setHex(event.target.value)}
            onBlur={() => onChange({ background: hexColor(hex) })}
          />
          <input
            value={hex}
            aria-label="Background hex"
            placeholder="None"
            className="w-20 rounded border border-[#d7d7d7] px-1 py-0.5 font-mono text-xs"
            onChange={(event) => {
              const next = event.target.value;
              setHex(next);
              if (hexColor(next) || next.trim() === "") onChange({ background: hexColor(next) });
            }}
          />
          {fill ? (
            <button
              type="button"
              className="underline"
              onClick={() => {
                setHex("");
                onChange({ background: "" });
              }}
            >
              None
            </button>
          ) : null}
        </label>
      }
    >
      {body}
    </BoxFrame>
  );
}
