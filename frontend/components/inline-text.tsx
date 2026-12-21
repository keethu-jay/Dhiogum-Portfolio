"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { escapeHtml, plainToInline, safeHref, sanitizeInline } from "@/frontend/blocks/rich-text";

const fonts = ["Clash Display", "Space Grotesk", "Georgia"] as const;

const fontStacks: Record<(typeof fonts)[number], string> = {
  "Clash Display": "var(--font-clash-display), sans-serif",
  "Space Grotesk": "var(--font-space-grotesk), sans-serif",
  Georgia: "Georgia, 'Palatino Linotype', Palatino, serif",
};

function cssColor(value: string) {
  const color = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(color)) return color.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(color)) {
    return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`.toLowerCase();
  }
  const rgb = color.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!rgb) return "";
  const part = (channel: string) => Number(channel).toString(16).padStart(2, "0");
  return `#${part(rgb[1] ?? "0")}${part(rgb[2] ?? "0")}${part(rgb[3] ?? "0")}`;
}

function walk(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml(node.textContent ?? "");
  }

  if (!(node instanceof HTMLElement)) {
    return "";
  }

  if (node.tagName === "BR") {
    return "<br>";
  }

  let html = [...node.childNodes].map(walk).join("");
  const weight = node.style.fontWeight;
  const bold = node.tagName === "STRONG" || node.tagName === "B" || weight === "bold" || Number(weight) >= 600;
  const italic = node.tagName === "EM" || node.tagName === "I" || node.style.fontStyle === "italic";
  const underline = node.tagName === "U" || node.style.textDecorationLine.includes("underline") || node.style.textDecoration.includes("underline");

  if (node.tagName === "A") {
    const href = safeHref(node.getAttribute("href") ?? "");
    html = href ? `<a href="${escapeHtml(href)}">${html}</a>` : html;
  }

  const size = Number.parseFloat(node.style.fontSize);
  const color = cssColor(node.style.color) || (node.tagName === "FONT" ? cssColor(node.getAttribute("color") ?? "") : "");
  if ((node.tagName === "SPAN" || node.tagName === "FONT") && (Number.isFinite(size) || color)) {
    const parts: string[] = [];
    if (Number.isFinite(size)) parts.push(`font-size:${Math.min(160, Math.max(12, Math.round(size)))}px`);
    if (color) parts.push(`color:${color}`);
    if (parts.length > 0) html = `<span style="${parts.join(";")}">${html}</span>`;
  }

  if (underline) html = `<u>${html}</u>`;
  if (italic) html = `<em>${html}</em>`;
  if (bold) html = `<strong>${html}</strong>`;
  return html;
}

export function htmlFromEditable(root: HTMLElement) {
  return sanitizeInline([...root.childNodes].map(walk).join(""));
}

function caretRange(x: number, y: number) {
  const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
  return doc.caretRangeFromPoint?.(x, y) ?? null;
}

function selectWord(range: Range) {
  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) {
    range.collapse(true);
    return range;
  }

  const value = node.textContent ?? "";
  let start = range.startOffset;
  let end = start;
  while (start > 0 && /\S/.test(value[start - 1] ?? "")) start -= 1;
  while (end < value.length && /\S/.test(value[end] ?? "")) end += 1;
  range.setStart(node, start);
  range.setEnd(node, end);
  return range;
}

function placeCaret(node: HTMLElement, x: number, y: number) {
  node.focus();
  const range = caretRange(x, y);
  if (!range || !node.contains(range.startContainer)) return;
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(selectWord(range));
}

type StyleChange = { headingSize?: number; headingFont?: string; headingColor?: string };
type BarState = { heading: boolean; href: string; bold: boolean; italic: boolean; underline: boolean; color: string };

function caretElement() {
  const anchor = window.getSelection()?.anchorNode;
  if (anchor instanceof Element) return anchor;
  return anchor?.parentElement ?? null;
}

function fontPixels(node: Element | null) {
  const editable = node?.closest("[data-inline='body'], [data-inline='heading']");
  if (!(editable instanceof HTMLElement)) return 18;
  const px = Number.parseFloat(getComputedStyle(editable).fontSize);
  return Number.isFinite(px) ? Math.round(px) : 18;
}

/** Remembers the size on the paragraph so it survives a save. */
function applyBodySize(node: Element | null, px: number) {
  const editable = node?.closest("[data-inline='body']");
  if (!(editable instanceof HTMLElement)) return;
  const size = Math.min(160, Math.max(12, Math.round(px)));
  editable.style.fontSize = `${size}px`;
  const only = editable.childNodes.length === 1 ? editable.firstChild : null;
  const current = only instanceof HTMLElement && only.dataset.size === "1" ? only : null;
  const span = current ?? document.createElement("span");
  span.dataset.size = "1";
  span.style.fontSize = `${size}px`;
  if (!current) {
    while (editable.firstChild) span.appendChild(editable.firstChild);
    editable.appendChild(span);
  }
  editable.dispatchEvent(new Event("input", { bubbles: true }));
}

function commandOn(command: "bold" | "italic" | "underline") {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

/** Text controls sit in the top bar while the words are being edited. */
function FormatBar({
  root,
  headingSize,
  headingFont,
  headingColor,
  onStyle,
}: {
  root: React.RefObject<HTMLElement | null>;
  headingSize: number;
  headingFont: string;
  headingColor: string;
  onStyle: (patch: StyleChange) => void;
}) {
  const [box, setBox] = useState<BarState | null>(null);
  const slot = useSyncExternalStore(
    () => () => undefined,
    () => document.getElementById("text-tools"),
    () => null,
  );
  const [link, setLink] = useState("");
  const [linking, setLinking] = useState(false);
  const [sizeText, setSizeText] = useState("18");
  const sizeFocus = useRef(false);
  const range = useRef<Range | null>(null);

  useEffect(() => {
    function read() {
      const selection = window.getSelection();
      const node = selection?.anchorNode;
      if (!selection || selection.rangeCount === 0 || !node || !root.current?.contains(node)) {
        setBox(null);
        setLinking(false);
        return;
      }

      const element = node instanceof Element ? node : node.parentElement;
      if (element?.closest("[data-inline='plain']")) {
        setBox(null);
        setLinking(false);
        return;
      }

      const heading = Boolean(element?.closest("[data-inline='heading']"));
      const anchor = element?.closest("a");
      const href = anchor?.getAttribute("href") ?? "";
      range.current = selection.getRangeAt(0).cloneRange();
      setBox({
        heading,
        href,
        bold: commandOn("bold"),
        italic: commandOn("italic"),
        underline: commandOn("underline"),
        color: cssColor(element instanceof HTMLElement ? element.style.color : "") || cssColor(element ? getComputedStyle(element).color : "") || "#faf7f2",
      });
      if (!linking) setLink(href);
      if (!sizeFocus.current) setSizeText(String(fontPixels(element)));
    }

    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, [linking, root]);

  function paint(color: string) {
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return;
    const selection = window.getSelection();
    if (range.current && selection) {
      selection.removeAllRanges();
      selection.addRange(range.current);
    }
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand("foreColor", false, color);
    setBox((current) => (current ? { ...current, color } : current));
  }

  function mark(command: "bold" | "italic" | "underline" | "unlink") {
    const selection = window.getSelection();
    if (range.current && selection) {
      selection.removeAllRanges();
      selection.addRange(range.current);
    }
    document.execCommand(command);
  }

  function applyLink() {
    const href = safeHref(link);
    if (!href) return;
    const selection = window.getSelection();
    const node = selection?.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    const anchor = element?.closest("a");
    if (anchor && root.current?.contains(anchor)) {
      anchor.setAttribute("href", href);
      anchor.dispatchEvent(new Event("input", { bubbles: true }));
      setLinking(false);
      return;
    }

    if (range.current && selection) {
      selection.removeAllRanges();
      selection.addRange(range.current);
    }
    document.execCommand("createLink", false, href);
    setLinking(false);
  }

  if (!box || !slot) return null;

  const tool = (on: boolean) =>
    `grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-bold ${on ? "bg-[#181818] text-white" : "hover:bg-[#f3f1ef]"}`;
  const fontName = (fonts.includes(headingFont as (typeof fonts)[number]) ? headingFont : "Clash Display") as (typeof fonts)[number];

  return createPortal(
    <div
      data-edit-popup
      className="flex flex-wrap items-center gap-2 border-b border-[#ece7e2] bg-white px-4 py-2"
      style={{ color: "#181818" }}
      onMouseDown={(event) => {
        const target = event.target;
        if (target instanceof Element && target.closest("input, select")) return;
        event.preventDefault();
      }}
    >
      {box.heading ? (
        <>
          <select
            aria-label="Font"
            value={fontName}
            className="h-9 rounded-lg border border-[#e4e0db] bg-white px-3 text-sm"
            style={{ fontFamily: fontStacks[fontName] }}
            onChange={(event) => onStyle({ headingFont: event.target.value })}
          >
            {fonts.map((name) => (
              <option key={name} value={name} style={{ fontFamily: fontStacks[name] }}>
                {name}
              </option>
            ))}
          </select>
          <span className="flex h-9 items-center rounded-lg border border-[#e4e0db]">
            <button
              type="button"
              aria-label="Smaller"
              className="h-9 w-8 text-lg"
              onClick={() => onStyle({ headingSize: Math.max(12, headingSize - 1) })}
            >
              −
            </button>
            <input
              aria-label="Size"
              type="number"
              min={12}
              max={160}
              value={headingSize}
              className="w-12 border-x border-[#e4e0db] bg-transparent text-center text-sm"
              onChange={(event) => onStyle({ headingSize: Number(event.target.value) })}
            />
            <button
              type="button"
              aria-label="Larger"
              className="h-9 w-8 text-lg"
              onClick={() => onStyle({ headingSize: Math.min(160, headingSize + 1) })}
            >
              +
            </button>
          </span>
          <input
            type="color"
            aria-label="Text color"
            value={/^#[0-9a-fA-F]{6}$/.test(headingColor) ? headingColor : "#c9864a"}
            className="h-9 w-9 cursor-pointer rounded-lg border border-[#e4e0db] bg-white p-1"
            onChange={(event) => onStyle({ headingColor: event.target.value })}
          />
        </>
      ) : (
        <>
          <button type="button" aria-pressed={box.bold} className={tool(box.bold)} onClick={() => mark("bold")}>
            <span className="font-bold">B</span>
          </button>
          <button type="button" aria-pressed={box.italic} className={tool(box.italic)} onClick={() => mark("italic")}>
            <span className="italic">I</span>
          </button>
          <button type="button" aria-pressed={box.underline} className={tool(box.underline)} onClick={() => mark("underline")}>
            <span className="underline">U</span>
          </button>
          <span className="flex h-9 items-center rounded-lg border border-[#e4e0db]">
            <button
              type="button"
              aria-label="Smaller"
              className="h-9 w-8 text-lg"
              onClick={() => {
                const element = caretElement();
                const next = Math.max(12, fontPixels(element) - 1);
                setSizeText(String(next));
                applyBodySize(element, next);
              }}
            >
              −
            </button>
            <input
              aria-label="Font size"
              type="number"
              min={12}
              max={160}
              value={sizeText}
              className="w-12 border-x border-[#e4e0db] bg-transparent text-center text-sm"
              onFocus={() => {
                sizeFocus.current = true;
              }}
              onChange={(event) => {
                const raw = event.target.value;
                setSizeText(raw);
                const n = Number(raw);
                if (raw.trim() !== "" && Number.isFinite(n) && n >= 12 && n <= 160) {
                  applyBodySize(caretElement(), n);
                }
              }}
              onBlur={() => {
                sizeFocus.current = false;
                const n = Number(sizeText);
                const anchor = window.getSelection()?.anchorNode;
                const element = anchor instanceof Element ? anchor : anchor?.parentElement ?? null;
                if (sizeText.trim() === "" || !Number.isFinite(n)) {
                  setSizeText(String(fontPixels(element)));
                  return;
                }
                const next = Math.min(160, Math.max(12, Math.round(n)));
                setSizeText(String(next));
                applyBodySize(element, next);
              }}
            />
            <button
              type="button"
              aria-label="Larger"
              className="h-9 w-8 text-lg"
              onClick={() => {
                const element = caretElement();
                const next = Math.min(160, fontPixels(element) + 1);
                setSizeText(String(next));
                applyBodySize(element, next);
              }}
            >
              +
            </button>
          </span>
          <input
            type="color"
            aria-label="Text color"
            value={box.color}
            className="h-9 w-9 cursor-pointer rounded-lg border border-[#e4e0db] bg-white p-1"
            onChange={(event) => paint(event.target.value)}
          />
          <button type="button" className={tool(linking || Boolean(box.href))} onClick={() => setLinking(true)}>
            Link
          </button>
          {box.href ? (
            <button type="button" className={tool(false)} onClick={() => mark("unlink")}>
              Remove link
            </button>
          ) : null}
          {linking || box.href ? (
            <form
              className="flex items-center gap-1"
              onSubmit={(event) => {
                event.preventDefault();
                applyLink();
              }}
            >
              <input
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="https://"
                aria-label="Link address"
                className="h-9 w-52 rounded-lg border border-[#e4e0db] px-3 text-sm"
              />
            </form>
          ) : null}
        </>
      )}
    </div>,
    slot,
  );
}

export function InlineRoot({
  children,
  headingSize,
  headingFont,
  headingColor = "",
  onStyle,
}: {
  children: ReactNode;
  headingSize: number;
  headingFont: string;
  headingColor?: string;
  onStyle: (patch: StyleChange) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div ref={root}>
      {children}
      <FormatBar root={root} headingSize={headingSize} headingFont={headingFont} headingColor={headingColor} onStyle={onStyle} />
    </div>
  );
}

/** Double-click turns this into the text you type. A single click does not. */
export function EditableWords({
  text,
  heading = false,
  plain = false,
  as,
  className,
  style,
  autoFocusAt,
  onCommit,
  onSplit,
  onMerge,
}: {
  text: string;
  heading?: boolean;
  /** One line of words, saved as typed, with no bold or link menu. */
  plain?: boolean;
  as?: "p" | "h1" | "h2" | "span" | "div";
  className: string;
  style?: React.CSSProperties;
  autoFocusAt?: { x: number; y: number } | null;
  onCommit: (value: string) => void;
  onSplit?: (before: string, after: string) => void;
  onMerge?: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [live, setLive] = useState(Boolean(autoFocusAt));
  const point = useRef(autoFocusAt ?? null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (live) {
      if (node.dataset.filled === "1") return;
      node.dataset.filled = "1";
      if (heading || plain) node.textContent = text;
      else node.innerHTML = plainToInline(text);
      const at = point.current;
      if (at) placeCaret(node, at.x, at.y);
      else {
        node.focus();
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(node);
        range.collapse(false);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      point.current = null;
      return;
    }

    delete node.dataset.filled;
    if (heading || plain) {
      if (node.textContent !== text) node.textContent = text;
    } else if (node.innerHTML !== plainToInline(text)) {
      node.innerHTML = plainToInline(text);
    }
  }, [heading, live, plain, text]);

  function begin(event: MouseEvent<HTMLElement>) {
    point.current = { x: event.clientX, y: event.clientY };
    setLive(true);
  }

  const Tag = as ?? (heading ? "h1" : "p");

  return (
    <Tag
      ref={ref as React.RefObject<HTMLHeadingElement & HTMLParagraphElement>}
      data-inline={plain ? "plain" : heading ? "heading" : "body"}
      className={className}
      style={style}
      contentEditable={live}
      suppressContentEditableWarning
      onMouseDown={(event) => {
        if (!live) event.preventDefault();
        const anchor = (event.target as HTMLElement).closest?.("a");
        if (anchor) event.preventDefault();
      }}
      onDoubleClick={begin}
      onInput={() => {
        const node = ref.current;
        if (!node) return;
        onCommit(heading || plain ? (node.textContent ?? "") : htmlFromEditable(node));
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Element && next.closest("[data-edit-popup]")) return;
        setLive(false);
      }}
      onKeyDown={(event) => {
        if (!live || heading || plain) return;
        if (event.key === "Enter" && !event.shiftKey && onSplit && ref.current) {
          event.preventDefault();
          const selection = window.getSelection();
          if (!selection || selection.rangeCount === 0) return;
          const current = selection.getRangeAt(0);
          const after = current.cloneRange();
          after.selectNodeContents(ref.current);
          after.setStart(current.endContainer, current.endOffset);
          const before = current.cloneRange();
          before.selectNodeContents(ref.current);
          before.setEnd(current.startContainer, current.startOffset);
          const lead = document.createElement("div");
          const tail = document.createElement("div");
          lead.appendChild(before.cloneContents());
          tail.appendChild(after.cloneContents());
          onSplit(htmlFromEditable(lead), htmlFromEditable(tail));
        }
        if (event.key === "Backspace" && onMerge && ref.current) {
          const selection = window.getSelection();
          if (!selection || !selection.isCollapsed || selection.rangeCount === 0) return;
          const probe = document.createRange();
          probe.selectNodeContents(ref.current);
          const caret = selection.getRangeAt(0);
          probe.setEnd(caret.startContainer, caret.startOffset);
          if (probe.toString().length === 0) {
            event.preventDefault();
            onMerge();
          }
        }
      }}
    />
  );
}

/** The words visitors see. In the editor, a double-click types in place. */
export function LiveText({
  text,
  className = "",
  as = "span",
  onCommit,
}: {
  text: string;
  className?: string;
  as?: "p" | "h1" | "h2" | "span" | "div";
  onCommit?: (value: string) => void;
}) {
  if (!onCommit) {
    if (!text) return null;
    const Tag = as;
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <EditableWords
      plain
      as={as}
      text={text}
      className={className}
      style={text.length === 0 ? { minWidth: "2.5rem", outline: "1px dashed currentColor" } : undefined}
      onCommit={onCommit}
    />
  );
}
