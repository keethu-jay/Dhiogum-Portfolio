"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ContactBox, ContactLine } from "@/backend/site-words";
import { LiveText } from "@/frontend/components/inline-text";
import { SiteWords, useSiteCopy } from "@/frontend/components/site-copy";

function safeHref(value: string) {
  const href = value.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href;
  return "";
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0">
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

function knownFields(lines: ContactLine[]) {
  const patch: { contactLines: ContactLine[]; email?: string; instagram?: string } = { contactLines: lines };
  const mail = lines.find((line) => line.id === "email");
  if (mail) {
    const address = mail.href.replace(/^mailto:/i, "").split("?")[0]?.trim() ?? "";
    if (address.includes("@")) patch.email = address;
    else if (mail.text.includes("@")) patch.email = mail.text.trim();
  }
  const instagram = lines.find((line) => line.id === "instagram");
  if (instagram) {
    const handle = instagram.text.replace(/^@/, "").trim();
    if (handle) patch.instagram = handle;
  }
  return patch;
}

/** Email, Instagram, and any other contact line. The same card is on About and Inquiries. */
export function ContactCard({ className = "", fit = false }: { className?: string; fit?: boolean }) {
  const { copy, save } = useSiteCopy();
  const ref = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState(false);
  const box = copy.contactBox;

  useEffect(() => {
    if (!save) return;
    function down(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node) || ref.current?.contains(target)) return;
      setSelected(false);
    }
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [save]);

  function write(lines: ContactLine[]) {
    save?.(knownFields(lines));
  }

  function changeLine(id: string, patch: Partial<ContactLine>) {
    write(copy.contactLines.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }

  function addLine() {
    const id = crypto.randomUUID().slice(0, 8);
    write([...copy.contactLines, { id, text: "New contact", href: "https://" }]);
    setSelected(true);
  }

  function resize(edge: "se" | "e" | "s", event: ReactPointerEvent<HTMLElement>) {
    const node = ref.current;
    if (!save || !node || event.button !== 0) return;
    const commit = save;
    event.stopPropagation();
    event.preventDefault();
    const card = node;
    const scale = card.offsetWidth > 0 ? card.getBoundingClientRect().width / card.offsetWidth : 1;
    const origin = { x: event.clientX, y: event.clientY, w: card.offsetWidth, h: card.offsetHeight };
    let next: ContactBox = { width: origin.w, height: origin.h };

    function onMove(move: PointerEvent) {
      const dx = (move.clientX - origin.x) / scale;
      const dy = (move.clientY - origin.y) / scale;
      const width = edge === "s" ? origin.w : Math.min(900, Math.max(140, Math.round(origin.w + dx)));
      const height = edge === "e" ? origin.h : Math.min(900, Math.max(80, Math.round(origin.h + dy)));
      next = { width, height };
      card.style.width = `${width}px`;
      card.style.height = `${height}px`;
      card.style.maxWidth = `${width}px`;
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      commit({ contactBox: next });
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <aside
      ref={ref}
      data-contact-card=""
      className={`relative flex w-full flex-col border-[3px] border-ink bg-line p-4 text-ink ${className}`}
      style={
        box && !fit
          ? {
              width: `min(100%, ${box.width}px)`,
              height: box.height,
              maxWidth: "100%",
              outline: selected ? "2px solid var(--foreground)" : undefined,
            }
          : selected
            ? { outline: "2px solid var(--foreground)" }
            : undefined
      }
      onPointerDown={
        save
          ? (event) => {
              event.stopPropagation();
              setSelected(true);
            }
          : undefined
      }
    >
      {save ? (
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2 bg-white px-2 py-1 text-xs font-bold text-[#181818]">
          <span>Contact</span>
          <button type="button" className="rounded-full px-2 py-1" onClick={addLine}>
            Add a line
          </button>
        </div>
      ) : null}
      <div className={box && !fit ? "min-h-0 flex-1 overflow-auto" : ""}>
        <SiteWords as="p" field="contactTitle" className="font-display text-lg font-bold leading-none sm:text-xl" />
        <ul className="mt-3 flex flex-col gap-3">
          {copy.contactLines.map((line) => {
            const href = safeHref(line.href);
            const instagram = /instagram\.com/i.test(line.href);
            const textClass = "text-sm font-bold leading-5 sm:text-base";
            const body = save ? (
              <LiveText as="span" text={line.text} onCommit={(text) => changeLine(line.id, { text })} className={textClass} />
            ) : (
              <span className={textClass}>{line.text}</span>
            );

            return (
              <li key={line.id}>
                {save ? (
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <div className={instagram ? "inline-flex items-center gap-2" : "block break-all underline"}>
                        {instagram ? <InstagramIcon /> : null}
                        {body}
                      </div>
                      <input
                        value={line.href}
                        aria-label={`Link for ${line.text || "contact"}`}
                        placeholder="https:// or mailto:"
                        onChange={(event) => changeLine(line.id, { href: event.target.value })}
                        className="mt-1 w-full border border-ink/40 bg-transparent px-1 py-0.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${line.text || "contact line"}`}
                      className="grid h-6 w-6 shrink-0 place-items-center text-lg leading-none"
                      onClick={() => write(copy.contactLines.filter((item) => item.id !== line.id))}
                    >
                      ×
                    </button>
                  </div>
                ) : href ? (
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel={href.startsWith("http") ? "noreferrer" : undefined}
                    className={instagram ? "inline-flex items-center gap-2" : "block break-all underline"}
                  >
                    {instagram ? <InstagramIcon /> : null}
                    {body}
                  </a>
                ) : (
                  <p className={instagram ? "inline-flex items-center gap-2" : "block break-all"}>{body}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {save && selected ? (
        <>
          <div
            role="button"
            aria-label="Drag the right edge to resize"
            className="absolute bottom-3 right-0 top-3 z-10 w-2 cursor-ew-resize"
            style={{ touchAction: "none" }}
            onPointerDown={(event) => resize("e", event)}
          />
          <div
            role="button"
            aria-label="Drag the bottom edge to resize"
            className="absolute bottom-0 left-3 right-3 z-10 h-2 cursor-ns-resize"
            style={{ touchAction: "none" }}
            onPointerDown={(event) => resize("s", event)}
          />
          <div
            role="button"
            aria-label="Drag the corner to resize"
            className="absolute bottom-0 right-0 z-20 h-5 w-5 border-2 border-[#181818] bg-white"
            style={{ cursor: "nwse-resize", touchAction: "none" }}
            onPointerDown={(event) => resize("se", event)}
          />
        </>
      ) : null}
    </aside>
  );
}
