"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { CatalogWork } from "@/backend/artwork";
import { LiveText } from "@/frontend/components/inline-text";
import { cssPaint, isPaint } from "@/frontend/components/palette";
import { clampFocus, useAlbumEdit } from "@/frontend/editor/album-edit";

function frameOf(work: CatalogWork) {
  return work.album?.frame ?? { width: work.width, height: work.height };
}

function borderOf(work: CatalogWork) {
  return work.album?.border ?? { color: "var(--panel)", width: 10 };
}

/** The six thesis pictures, crossfading on their own page. */
export function ThesisSlideshow({
  works,
  editing = false,
  kicker = "THESIS",
  title = "Personal Spaces",
  onLabel,
}: {
  works?: CatalogWork[];
  editing?: boolean;
  kicker?: string;
  title?: string;
  onLabel?: (patch: { kicker?: string; title?: string }) => void;
}) {
  const edit = useAlbumEdit();
  const frameRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [list, setList] = useState<CatalogWork[]>(works ?? []);
  const workKey = (works ?? []).map((item) => `${item.id}\t${item.title}\t${item.src}`).join("|");
  const [seenWorks, setSeenWorks] = useState(workKey);
  if (works && seenWorks !== workKey) {
    setSeenWorks(workKey);
    setList(works);
  }
  const count = list.length;
  const current = list[index];
  const shared = list.find((item) => item.album?.frame) ?? current;
  const frame = shared ? frameOf(shared) : { width: 16, height: 9 };
  const border = shared ? borderOf(shared) : { color: "var(--panel)", width: 10 };

  useEffect(() => {
    if (works) return;

    let cancel = false;
    fetch("/api/artwork")
      .then((response) => response.json())
      .then((body: { works?: CatalogWork[] }) => {
        if (!cancel && Array.isArray(body.works)) {
          setList(body.works.filter((item) => item.group === "thesis"));
        }
      })
      .catch(() => undefined);

    return () => {
      cancel = true;
    };
  }, [works]);

  useEffect(() => {
    if (!editing || !edit) return;
    edit.note(list);
  }, [edit, editing, list]);

  useEffect(() => {
    if (!editing || !edit) return;
    edit.listen(setList);
    return () => edit.listen(null);
  }, [edit, editing]);

  function resizeFrame(edge: "e" | "s" | "se", event: ReactPointerEvent<HTMLDivElement>) {
    if (!editing || !edit || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const node = frameRef.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    const origin = { x: event.clientX, y: event.clientY, width: frame.width, height: frame.height, box };
    const tone = isPaint(border.color) || border.color.startsWith("var(") ? border : { color: "line", width: border.width };

    function move(ev: PointerEvent) {
      const dx = ev.clientX - origin.x;
      const dy = ev.clientY - origin.y;
      let width = origin.width;
      let height = origin.height;
      if (edge !== "s") width = Math.round(origin.width * Math.max(40, origin.box.width + dx) / origin.box.width);
      if (edge !== "e") height = Math.round(origin.height * Math.max(40, origin.box.height + dy) / origin.box.height);
      width = Math.min(4000, Math.max(40, width));
      height = Math.min(4000, Math.max(40, height));
      edit?.saveFrame({ width, height }, { color: tone.color, width: tone.width });
    }

    function up() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function step(direction: -1 | 1) {
    if (count < 1) return;
    const next = (index + direction + count) % count;
    setIndex(next);
    const work = list[next];
    if (editing && edit?.selectedId && work) edit.select(work.id);
  }

  return (
    <section className="bg-background pb-2">
      <div className="flex w-[min(26rem,62%)] items-center justify-center bg-muted py-3 sm:py-4">
        {editing && onLabel ? (
          <LiveText as="p" text={kicker} onCommit={(value) => onLabel({ kicker: value })} className="font-display text-2xl font-bold tracking-wide text-ink sm:text-3xl" />
        ) : (
          <p className="font-display text-2xl font-bold tracking-wide text-ink sm:text-3xl">{kicker}</p>
        )}
      </div>
      <div className="mt-8 flex items-center gap-4 px-4 sm:mt-10 sm:gap-6 sm:px-8">
        <span className="h-[3px] flex-1 bg-muted" />
        {editing && onLabel ? (
          <LiveText as="h1" text={title} onCommit={(value) => onLabel({ title: value })} className="shrink-0 text-center font-display text-3xl font-bold sm:text-5xl" />
        ) : (
          <h1 className="shrink-0 text-center font-display text-3xl font-bold sm:text-5xl">{title}</h1>
        )}
        <span className="h-[3px] flex-1 bg-muted" />
      </div>
      <div className="mx-auto mt-10 flex items-center gap-2 px-2 sm:mt-12 sm:gap-4 sm:px-6">
        <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className="shrink-0 px-1 text-foreground">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-12 w-8 sm:h-16 sm:w-10">
            <path d="M16 4 L7 12 L16 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex min-w-0 flex-1 justify-center">
          <div
            ref={frameRef}
            className="relative w-full bg-background"
            style={{
              aspectRatio: `${frame.width} / ${frame.height}`,
              width: `min(100%, ${(32 * frame.width) / frame.height}rem)`,
              border: `${border.width}px solid ${cssPaint(border.color, border.color)}`,
              boxSizing: "border-box",
            }}
          >
            {list.map((work, itemIndex) => {
              const active = itemIndex === index;
              const crop = work.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 };
              const picture = (
                <img
                  src={work.src}
                  alt={`${work.title}, ${work.year}`}
                  width={work.width}
                  height={work.height}
                  draggable={false}
                  className="pointer-events-none absolute max-w-none"
                  style={{
                    width: `${crop.zoom * 100}%`,
                    height: `${crop.zoom * 100}%`,
                    left: `calc(50% - ${crop.x * crop.zoom * 100}%)`,
                    top: `calc(50% - ${crop.y * crop.zoom * 100}%)`,
                  }}
                />
              );
              const className = `absolute inset-0 overflow-hidden ${active ? "opacity-100" : "pointer-events-none opacity-0"} transition-opacity duration-700`;

              if (editing) {
                return (
                  <button
                    key={work.id}
                    type="button"
                    aria-hidden={!active}
                    aria-pressed={edit?.selectedId === work.id}
                    tabIndex={active ? 0 : -1}
                    aria-label={`Edit ${work.title}`}
                    className={`${className} cursor-grab active:cursor-grabbing`}
                    onPointerDown={(event) => {
                      if (!active || event.button !== 0) return;
                      const box = event.currentTarget.getBoundingClientRect();
                      const origin = { x: event.clientX, y: event.clientY, cropX: crop.x, cropY: crop.y, moved: false };
                      const zoom = crop.zoom;

                      function move(ev: PointerEvent) {
                        if (Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 4) return;
                        origin.moved = true;
                        edit?.save(work.id, {
                          crop: {
                            x: clampFocus(origin.cropX - (ev.clientX - origin.x) / box.width / zoom, zoom),
                            y: clampFocus(origin.cropY - (ev.clientY - origin.y) / box.height / zoom, zoom),
                            zoom,
                          },
                          frame,
                          border: isPaint(border.color) || border.color.startsWith("var(") ? border : { color: "line", width: border.width },
                        });
                      }

                      function up() {
                        window.removeEventListener("pointermove", move);
                        window.removeEventListener("pointerup", up);
                        if (!origin.moved) edit?.select(work.id);
                      }

                      window.addEventListener("pointermove", move);
                      window.addEventListener("pointerup", up);
                    }}
                  >
                    {picture}
                  </button>
                );
              }

              return (
                <Link
                  key={work.id}
                  href={`/portfolio/work/${work.id}?from=${encodeURIComponent("/portfolio/thesis")}`}
                  aria-hidden={!active}
                  tabIndex={active ? 0 : -1}
                  className={className}
                >
                  {picture}
                </Link>
              );
            })}
            {editing ? (
              <>
                <div role="button" aria-label="Drag the right edge to resize the frame" className="absolute bottom-3 right-0 top-3 z-20 w-2 cursor-ew-resize" style={{ touchAction: "none" }} onPointerDown={(event) => resizeFrame("e", event)} />
                <div role="button" aria-label="Drag the bottom edge to resize the frame" className="absolute bottom-0 left-3 right-3 z-20 h-2 cursor-ns-resize" style={{ touchAction: "none" }} onPointerDown={(event) => resizeFrame("s", event)} />
                <div role="button" aria-label="Drag the corner to resize the frame" className="absolute bottom-0 right-0 z-30 h-5 w-5 border-2 border-foreground bg-line" style={{ cursor: "nwse-resize", touchAction: "none" }} onPointerDown={(event) => resizeFrame("se", event)} />
              </>
            ) : null}
          </div>
        </div>
        <button type="button" onClick={() => step(1)} aria-label="Next picture" className="shrink-0 px-1 text-foreground">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-12 w-8 sm:h-16 sm:w-10">
            <path d="M8 4 L17 12 L8 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </section>
  );
}
