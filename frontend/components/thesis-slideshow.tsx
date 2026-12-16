"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogWork } from "@/backend/artwork";
import { LiveText } from "@/frontend/components/inline-text";
import { useAlbumEdit } from "@/frontend/editor/album-edit";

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
  const [index, setIndex] = useState(0);
  const [list, setList] = useState<CatalogWork[]>(works ?? []);
  const count = list.length;
  const current = list[index];
  const frame = current ? frameOf(current) : { width: 16, height: 9 };
  const border = current ? borderOf(current) : { color: "var(--panel)", width: 10 };

  useEffect(() => {
    if (works) {
      setList(works);
      return;
    }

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
            className="relative w-full bg-background"
            style={{
              aspectRatio: `${frame.width} / ${frame.height}`,
              width: `min(100%, ${(32 * frame.width) / frame.height}rem)`,
              border: `${border.width}px solid ${border.color}`,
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
                    className={className}
                    onClick={() => edit?.select(work.id)}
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
