"use client";

import type { Data } from "@puckeditor/core";
import type { ReactNode } from "react";
import type { PageLook } from "@/backend/content-types";
import { readLook } from "@/frontend/components/page-look";
import { headingFontOf, headingSizeOf } from "@/frontend/blocks/text-block";
import { editorConfig } from "@/frontend/editor/config";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { PageLookField } from "@/frontend/editor/page-look-field";

type Anchor = { top: number; left: number };

type FieldConfig = {
  type?: string;
  label?: string;
  min?: number;
  max?: number;
  options?: { label: string; value: string | number }[];
  render?: (props: { value: unknown; onChange: (value: unknown) => void }) => ReactNode;
};

const fontStacks: Record<string, string> = {
  "Clash Display": "var(--font-clash-display), sans-serif",
  "Space Grotesk": "var(--font-space-grotesk), sans-serif",
  Georgia: "Georgia, 'Palatino Linotype', Palatino, serif",
};

const inputClass = "w-full rounded-2xl border border-[#d7d7d7] bg-white px-3 py-2 text-sm";

function place(anchor: Anchor) {
  const width = 360;
  const left = Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12));
  const top = Math.max(12, Math.min(anchor.top, window.innerHeight - 120));
  return { top, left, width };
}

/** Floating card for one section, or for the page colors and font. */
export function EditPopup({
  data,
  anchor,
  blockId,
  onChange,
  onClose,
  onRemove,
}: {
  data: Data;
  anchor: Anchor;
  blockId: string | null;
  onChange: (data: Data) => void;
  onClose: () => void;
  onRemove: (id: string) => void;
}) {
  const box = place(anchor);
  const { copy } = useSiteCopy();
  const block = blockId ? data.content.find((item) => String(item.props.id) === blockId) : null;
  const fields = block
    ? (editorConfig.components[block.type as keyof typeof editorConfig.components]?.fields as
        | Record<string, FieldConfig>
        | undefined)
    : undefined;
  const label = block
    ? (editorConfig.components[block.type as keyof typeof editorConfig.components]?.label ?? "Section")
    : "Colors and font";

  function setProp(key: string, value: unknown) {
    if (!block) {
      return;
    }

    onChange({
      ...data,
      content: data.content.map((item) =>
        String(item.props.id) === blockId ? { ...item, props: { ...item.props, [key]: value } } : item,
      ),
    });
  }

  function setTitle(title: string) {
    onChange({
      ...data,
      root: { ...data.root, props: { ...data.root?.props, title } },
    });
  }

  function setLook(look: PageLook) {
    const props = { ...(data.root?.props ?? {}), title: data.root?.props?.title ?? "", look };
    onChange({
      ...data,
      root: { ...data.root, props: props as typeof data.root.props },
    });
  }

  return (
    <div
      data-edit-popup
      className="fixed z-50 flex max-h-[min(32rem,calc(100vh-2rem))] flex-col gap-3 overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl"
      style={{ top: box.top, left: box.left, width: box.width, color: "#181818" }}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold">{label}</p>
        <button type="button" className="rounded-full px-2 py-1 text-sm" onClick={onClose} aria-label={copy.closeLabel}>
          ✕
        </button>
      </div>
      {block && fields
        ? Object.entries(fields).map(([key, field]) => key === "level" ? null : (
            <FieldControl
              key={key}
              name={field.label || key}
              field={field}
              value={
                key === "headingSize"
                  ? headingSizeOf(String(block.props.level ?? ""), block.props.headingSize)
                  : key === "headingFont"
                    ? headingFontOf(block.props.headingFont)
                    : block.props[key]
              }
              onChange={(value) => setProp(key, value)}
            />
          ))
        : null}
      {block ? null : (
        <>
          <label className="flex flex-col gap-1 text-sm">
            Page title
            <input
              className={inputClass}
              value={typeof data.root?.props?.title === "string" ? data.root.props.title : ""}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <PageLookField value={readLook((data.root?.props as { look?: unknown } | undefined)?.look)} onChange={setLook} />
        </>
      )}
      {block && blockId ? (
        <button
          type="button"
          className="rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold"
          onClick={() => onRemove(blockId)}
        >
          Remove this section
        </button>
      ) : null}
    </div>
  );
}

function FieldControl({
  name,
  field,
  value,
  onChange,
}: {
  name: string;
  field: FieldConfig;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (field.type === "custom" && field.render) {
    return (
      <div className="flex flex-col gap-1 text-sm">
        <span>{name}</span>
        {field.render({ value, onChange })}
      </div>
    );
  }

  if (field.type === "textarea") {
    return (
      <label className="flex flex-col gap-1 text-sm">
        {name}
        <textarea className={`${inputClass} min-h-28`} value={typeof value === "string" ? value : ""} onChange={(event) => onChange(event.target.value)} />
      </label>
    );
  }

  if (field.type === "number") {
    const number = typeof value === "number" && Number.isFinite(value) ? value : "";
    return (
      <label className="flex flex-col gap-1 text-sm">
        {name}
        <input
          type="number"
          min={field.min}
          max={field.max}
          className={inputClass}
          value={number}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </label>
    );
  }

  if (field.type === "select" && field.options) {
    const chosen = value == null ? "" : String(value);
    return (
      <label className="flex flex-col gap-1 text-sm">
        {name}
        <select
          className={inputClass}
          value={chosen}
          style={fontStacks[chosen] ? { fontFamily: fontStacks[chosen] } : undefined}
          onChange={(event) => onChange(event.target.value)}
        >
          {field.options.map((option) => {
            const optionValue = String(option.value);
            return (
              <option key={optionValue} value={optionValue} style={fontStacks[optionValue] ? { fontFamily: fontStacks[optionValue] } : undefined}>
                {option.label}
              </option>
            );
          })}
        </select>
      </label>
    );
  }

  if (field.type === "array") {
    return <p className="text-sm">Pictures are changed on the portfolio page.</p>;
  }

  return (
    <label className="flex flex-col gap-1 text-sm">
      {name}
      <input className={inputClass} value={typeof value === "string" ? value : ""} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
