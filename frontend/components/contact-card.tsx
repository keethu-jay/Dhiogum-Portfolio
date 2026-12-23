"use client";

/** Contact lines on About and Inquiries. The editor can add, edit, and reorder them. */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { contactIconOf, contactIcons, type ContactBox, type ContactIcon, type ContactLine, type ContactPage } from "@/backend/site-words";
import { cssPaint, isPaint } from "@/frontend/components/palette";
import { SiteWords, useSiteCopy } from "@/frontend/components/site-copy";
import { safeHref } from "@/frontend/blocks/rich-text";

const iconClass = "h-5 w-5 shrink-0";

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={iconClass}>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={iconClass}>
      <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={iconClass}>
      <path
        d="M7 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L17 13l4 1.5V18a2 2 0 0 1-2 2A16 16 0 0 1 5 6a2 2 0 0 1 2-3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={iconClass}>
      <path d="M10 13a5 5 0 0 0 7.07 0l1.41-1.41a5 5 0 0 0-7.07-7.07L10 5.93" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 11a5 5 0 0 0-7.07 0L5.5 12.41a5 5 0 0 0 7.07 7.07L14 18.07" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ContactIconMark({ icon }: { icon: ContactIcon }) {
  if (icon === "mail") return <MailIcon />;
  if (icon === "instagram") return <InstagramIcon />;
  if (icon === "phone") return <PhoneIcon />;
  if (icon === "link") return <LinkIcon />;
  return null;
}

/** Email stays plain text. Instagram and other link lines keep their address. */
function lineHref(line: ContactLine) {
  if (contactIconOf(line) === "mail" || line.id === "email") return null;
  return safeHref(line.href);
}

const iconLabels: Record<ContactIcon, string> = {
  mail: "Mail",
  instagram: "Instagram",
  phone: "Phone",
  link: "Link",
  none: "None",
};

/** Instagram, phone, and other link lines keep an address. Mail stays plain text. */
function lineHasLink(icon: ContactIcon) {
  return icon === "instagram" || icon === "phone" || icon === "link";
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
export function ContactCard({ className = "", page }: { className?: string; page: ContactPage }) {
  const { copy, save } = useSiteCopy();
  const ref = useRef<HTMLElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [popupAt, setPopupAt] = useState({ top: 12, left: 12 });
  const editingLine = copy.contactLines.find((line) => line.id === editingId) ?? null;
  const look = copy.contactLooks[page];
  const box = look.box;
  const fill = look.background && isPaint(look.background) ? cssPaint(look.background) : undefined;

  useEffect(() => {
    if (!save) return;
    function down(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (popup.current?.contains(target)) return;
      if (ref.current?.contains(target)) {
        if (!(target instanceof Element) || !target.closest("[data-contact-line]")) {
          setEditingId(null);
        }
        return;
      }
      setSelected(false);
      setEditingId(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setEditingId(null);
    }
    document.addEventListener("pointerdown", down);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", onKey);
    };
  }, [save]);

  function write(lines: ContactLine[]) {
    save?.(knownFields(lines));
  }

  function changeLine(id: string, patch: Partial<ContactLine>) {
    write(copy.contactLines.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }

  function placePopup(rect: DOMRect) {
    const width = 256;
    const height = 320;
    const below = rect.bottom + 8;
    const top = below + height > window.innerHeight - 12 ? Math.max(12, rect.top - height - 8) : below;
    setPopupAt({
      top,
      left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
    });
  }

  function addLine() {
    const id = crypto.randomUUID().slice(0, 8);
    write([...copy.contactLines, { id, text: "New contact", href: "https://", icon: "link" }]);
    setSelected(true);
    setEditingId(id);
    const card = ref.current?.getBoundingClientRect();
    if (card) placePopup(card);
  }

  function openLine(line: ContactLine, node: HTMLElement) {
    setSelected(true);
    setEditingId(line.id);
    placePopup(node.getBoundingClientRect());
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
      commit({
        contactLooks: {
          ...copy.contactLooks,
          [page]: { ...look, box: next },
        },
      });
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const card = (
    <aside
      ref={ref}
      data-contact-card=""
      className={`relative flex w-fit max-w-full flex-col border-[3px] border-ink bg-line p-4 text-ink ${save ? "w-full" : className}`}
      style={{
        // Saved width may grow the card, but never below the lines and never with a leftover empty height.
        width: box ? `min(100%, max(${box.width}px, max-content))` : undefined,
        height: "auto",
        background: fill,
        outline: selected ? "2px solid var(--foreground)" : undefined,
      }}
      onPointerDown={
        save
          ? (event) => {
              event.stopPropagation();
              setSelected(true);
            }
          : undefined
      }
    >
      <div>
        <SiteWords as="p" field="contactTitle" className="font-display text-lg font-bold leading-none sm:text-xl" />
        <ul className="mt-3 flex flex-col gap-3">
          {copy.contactLines.map((line) => {
            const href = lineHref(line);
            const icon = contactIconOf(line);
            const textClass = "text-base font-bold leading-5";
            const rowClass = "inline-flex items-center gap-2 no-underline";
            const lineBody = (
              <>
                <ContactIconMark icon={icon} />
                <span className={textClass}>{line.text}</span>
              </>
            );

            return (
              <li key={line.id}>
                {save ? (
                  <button
                    type="button"
                    data-contact-line=""
                    className={`${rowClass} bg-transparent p-0 text-left text-ink`}
                    onClick={(event) => {
                      event.stopPropagation();
                      openLine(line, event.currentTarget);
                    }}
                  >
                    {lineBody}
                  </button>
                ) : href ? (
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel={href.startsWith("http") ? "noreferrer" : undefined}
                    className={rowClass}
                  >
                    {lineBody}
                  </a>
                ) : (
                  <p className={rowClass}>{lineBody}</p>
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

  if (!save) return card;

  const icon = editingLine ? contactIconOf(editingLine) : "none";

  return (
    <div className={`flex w-fit max-w-full flex-col items-start ${className}`}>
      {card}
      <button type="button" className="mt-1 px-0 py-0.5 text-xs font-bold text-[#5c534c]" onClick={addLine}>
        Add a line
      </button>
      {editingLine
        ? createPortal(
            <div
              ref={popup}
              data-edit-popup
              className="fixed z-50 flex max-h-[min(20rem,calc(100vh-1.5rem))] w-64 flex-col gap-2 overflow-y-auto rounded-2xl bg-white p-3 shadow-2xl"
              style={{ top: popupAt.top, left: popupAt.left, color: "#181818" }}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <label className="flex flex-col gap-1 text-sm">
                Text
                <input
                  className="w-full rounded-lg border border-[#d7d7d7] bg-white px-2 py-1 text-sm"
                  value={editingLine.text}
                  onChange={(event) => {
                    const text = event.target.value;
                    const patch: Partial<ContactLine> = { text };
                    if (contactIconOf(editingLine) === "mail" && text.includes("@")) {
                      patch.href = `mailto:${text.trim()}`;
                    }
                    changeLine(editingLine.id, patch);
                  }}
                />
              </label>
              {lineHasLink(icon) ? (
                <label className="flex flex-col gap-1 text-sm">
                  Link
                  <input
                    className="w-full rounded-lg border border-[#d7d7d7] bg-white px-2 py-1 text-sm"
                    value={editingLine.href}
                    onChange={(event) => changeLine(editingLine.id, { href: event.target.value })}
                  />
                </label>
              ) : null}
              <label className="flex flex-col gap-1 text-sm">
                Icon
                <select
                  className="w-full rounded-lg border border-[#d7d7d7] bg-white px-2 py-1 text-sm"
                  value={icon}
                  onChange={(event) => changeLine(editingLine.id, { icon: event.target.value as ContactIcon })}
                >
                  {contactIcons.map((choice) => (
                    <option key={choice} value={choice}>
                      {iconLabels[choice]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="rounded-full px-3 py-1.5 text-sm font-bold text-white"
                style={{ background: "#b42318" }}
                onClick={() => {
                  write(copy.contactLines.filter((item) => item.id !== editingLine.id));
                  setEditingId(null);
                }}
              >
                Remove
              </button>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
