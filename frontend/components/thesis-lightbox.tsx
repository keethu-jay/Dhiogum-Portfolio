"use client";

import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type TouchEvent as ReactTouchEvent } from "react";
import { artworkAlt, artworkFacts, type CatalogWork } from "@/backend/artwork";
import { FramedPicture } from "@/frontend/components/framed-picture";
import { useSiteCopy } from "@/frontend/components/site-copy";

/** Full-screen view of one thesis picture, with keys, swipe, and a thumbnail strip. */
export function ThesisLightbox({
  works,
  index,
  onClose,
  onIndex,
}: {
  works: CatalogWork[];
  index: number;
  onClose: () => void;
  onIndex: (next: number) => void;
}) {
  const work = works[index];
  const { copy } = useSiteCopy();
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const facts = work ? artworkFacts(work) : null;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onIndex((index - 1 + works.length) % works.length);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        onIndex((index + 1) % works.length);
      }
      if (event.key === "Tab" && root.current) {
        const nodes = [...root.current.querySelectorAll<HTMLElement>("button, a, [href], [tabindex]:not([tabindex='-1'])")].filter(
          (node) => !node.hasAttribute("disabled"),
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onClose, onIndex, works.length]);

  if (!work || !facts || typeof document === "undefined") return null;

  function swipeEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = touchX.current;
    touchX.current = null;
    const end = event.changedTouches[0]?.clientX;
    if (start == null || end == null) return;
    const dx = end - start;
    if (Math.abs(dx) < 40) return;
    onIndex(dx < 0 ? (index + 1) % works.length : (index - 1 + works.length) % works.length);
  }

  // The editor board is scaled, which would trap a fixed overlay. Draw on the page instead.
  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={artworkAlt(work)}
      className="fixed inset-0 z-[80] flex flex-col bg-ink text-foreground"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-6">
        <button
          ref={closeBtn}
          type="button"
          onClick={onClose}
          aria-label={copy.closeLabel}
          className="grid h-11 min-w-11 place-items-center rounded-full border-[3px] border-line px-3 font-display text-lg font-bold"
        >
          {copy.closeLabel}
        </button>
        <p className="text-sm text-muted">
          {index + 1} / {works.length}
        </p>
        <Link
          href={`/portfolio/work/${work.id}?from=${encodeURIComponent("/portfolio/thesis")}`}
          className="site-button text-foreground"
        >
          {copy.viewDetails}
        </Link>
      </div>
      <div
        className="relative flex min-h-0 flex-1 flex-col px-2"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        onTouchStart={(event) => {
          touchX.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={swipeEnd}
      >
        {facts.title ? <h2 className="px-12 pt-2 text-center font-display text-3xl font-bold sm:text-4xl">{facts.title}</h2> : null}
        <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-6 lg:flex-row lg:items-center">
          <button
            type="button"
            onClick={() => onIndex((index - 1 + works.length) % works.length)}
            aria-label={copy.previousPicture}
            className="absolute left-1 z-10 grid h-11 w-11 place-items-center text-foreground"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-10 w-8">
              <path d="M16 4 L7 12 L16 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="flex min-h-0 w-full min-w-0 flex-1 items-center justify-center px-12 py-2">
            <FramedPicture work={work} maxHeight="calc(100dvh - 16rem)" />
          </div>
          {facts.medium || facts.year ? (
            <div className="flex w-full max-w-xs shrink-0 flex-col justify-center gap-4 px-12 pb-2 lg:w-52 lg:px-4">
              {facts.medium ? (
                <div>
                  <p className="text-sm text-muted">{copy.mediumField}</p>
                  <p className="text-lg font-bold">{facts.medium}</p>
                </div>
              ) : null}
              {facts.year ? (
                <div>
                  <p className="text-sm text-muted">{copy.yearField}</p>
                  <p className="text-lg font-bold">{facts.year}</p>
                </div>
              ) : null}
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => onIndex((index + 1) % works.length)}
            aria-label={copy.nextPicture}
            className="absolute right-1 z-10 grid h-11 w-11 place-items-center text-foreground"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-10 w-8">
              <path d="M8 4 L17 12 L8 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto px-3 py-3 sm:px-6">
        {works.map((item, itemIndex) => (
          <button
            key={item.id}
            type="button"
            aria-label={artworkAlt(item)}
            aria-current={itemIndex === index ? "true" : undefined}
            onClick={() => onIndex(itemIndex)}
            className={`h-14 w-20 shrink-0 overflow-hidden border-2 ${itemIndex === index ? "border-line" : "border-panel"}`}
          >
            <Image src={item.src} alt="" width={160} height={112} sizes="80px" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
