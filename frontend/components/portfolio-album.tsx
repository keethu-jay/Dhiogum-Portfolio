"use client";

/** Portfolio masonry of every artwork, with editor order, crop, and captions. */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { MasonryPhotoAlbum, type Photo } from "react-photo-album";
import "react-photo-album/masonry.css";
import { artworkAlt, artworkNeedsDetails, portfolioOrder, type CatalogWork, type PictureCrop } from "@/backend/artwork";
import { NeedsDetails } from "@/frontend/components/artwork-facts";
import { LiveText } from "@/frontend/components/inline-text";
import { shrinkPicture } from "@/frontend/components/shrink-picture";
import { cssPaint } from "@/frontend/components/palette";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { useAlbumEdit } from "@/frontend/editor/album-edit";
import { editHref } from "@/frontend/editor/edit-href";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

type AlbumPhoto = Photo & {
  id: string;
  title: string;
  year: string;
  medium: string;
  crop: PictureCrop;
  borderColor: string;
  borderWidth: number;
  position: number;
  count: number;
};

function framed(work: CatalogWork) {
  const crop = work.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 };
  const border = work.album?.border ?? { color: "line", width: 3 };
  return {
    width: work.album?.frame?.width ?? work.width,
    height: work.album?.frame?.height ?? work.height,
    crop,
    borderColor: border.color,
    borderWidth: border.width,
  };
}

function PositionField({ value, max, onCommit }: { value: number; max: number; onCommit: (next: number) => void }) {
  const [text, setText] = useState(String(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(String(value));
  }, [value]);

  return (
    <input
      type="number"
      min={1}
      max={max}
      value={text}
      aria-label={`Picture order, ${value} of ${max}`}
      className="w-12 rounded-full bg-ink/90 px-2 py-1 text-center text-sm font-bold text-foreground"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onFocus={() => {
        focused.current = true;
      }}
      onChange={(event) => setText(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        event.currentTarget.blur();
      }}
      onBlur={() => {
        focused.current = false;
        const n = Number(text);
        if (text.trim() === "" || !Number.isFinite(n)) {
          setText(String(value));
          return;
        }
        const next = Math.min(max, Math.max(1, Math.round(n)));
        setText(String(next));
        onCommit(next);
      }}
    />
  );
}

function savedLine(value: string | undefined) {
  return value?.trim() ?? "";
}

/** Dark cover with the saved title, medium, and year. Starter words stay visible so hover can be checked. */
function HoverCover({ photo }: { photo: AlbumPhoto }) {
  const title = savedLine(photo.title);
  const medium = savedLine(photo.medium);
  const year = savedLine(photo.year);
  if (!title && !medium && !year) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center gap-1 bg-ink/88 px-3 text-center text-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
      {title ? <p className="font-display text-xl font-bold sm:text-2xl">{title}</p> : null}
      {medium ? <p className="text-lg font-bold">{medium}</p> : null}
      {year ? <p className="text-lg font-bold">{year}</p> : null}
    </div>
  );
}

/** Public pictures are links, so the frame has to live on the link as well as the plain wrapper. */
function frameProps(props: { className?: string; style?: CSSProperties }, photo: AlbumPhoto) {
  return {
    className: `${props.className ?? ""} group`,
    style: {
      ...props.style,
      display: "block",
      position: "relative" as const,
      overflow: "hidden" as const,
      boxSizing: "border-box" as const,
      width: "100%",
      aspectRatio: "var(--react-photo-album--photo-width) / var(--react-photo-album--photo-height)",
      border: `${photo.borderWidth}px solid ${cssPaint(photo.borderColor, photo.borderColor)}`,
    },
  };
}

function toPhotos(works: CatalogWork[], editing: boolean): AlbumPhoto[] {
  const ordered = portfolioOrder(works);
  return ordered.map((work, index) => ({
    key: work.id,
    src: work.src,
    ...framed(work),
    alt: artworkAlt(work),
    href: editing ? undefined : `/portfolio/work/${work.id}?from=${encodeURIComponent("/portfolio")}`,
    id: work.id,
    position: index + 1,
    count: ordered.length,
    title: work.title,
    year: work.year,
    medium: work.medium,
  }));
}

/**
 * Portfolio album. The pictures sit in the middle 70% of the page.
 * In the editor, the add button sits at the bottom, where the next picture lands.
 */
export function PortfolioAlbum({
  works = [],
  editing = false,
  albumWidth = 840,
}: {
  works?: CatalogWork[];
  editing?: boolean;
  /** Server width for the masonry, so the first paint uses the same column count as the screen. */
  albumWidth?: number;
}) {
  const edit = useAlbumEdit();
  const { copy } = useSiteCopy();
  const [list, setList] = useState(works);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef(works);
  const wordTimer = useRef<number | null>(null);
  const pictures = editing ? list : works;

  useEffect(() => {
    listRef.current = pictures;
  }, [pictures]);

  useEffect(() => {
    edit?.note(list);
  }, [edit, list]);

  useEffect(() => {
    edit?.listen(setList);
    return () => edit?.listen(null);
  }, [edit]);

  useEffect(() => {
    if (!editing) {
      return;
    }

    let cancel = false;
    fetch("/api/artwork")
      .then((response) => response.json())
      .then((body: { works?: CatalogWork[] }) => {
        if (!cancel && Array.isArray(body.works)) {
          setList(body.works);
        }
      })
      .catch(() => {
        if (!cancel) {
          setError("The pictures could not be loaded.");
        }
      });

    return () => {
      cancel = true;
    };
  }, [editing, works]);

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) {
      return;
    }

    setPending(true);
    setError("");
    let next = pictures;

    for (const file of files) {
      try {
        const shrunk = await shrinkPicture(file);
        const body = new FormData();
        body.set("file", shrunk.file);
        body.set("width", String(shrunk.width));
        body.set("height", String(shrunk.height));
        const response = await fetch("/api/artwork", { method: "POST", body });
        const payload = (await response.json().catch(() => null)) as { works?: CatalogWork[]; error?: string } | null;
        if (!response.ok || !payload?.works) {
          setError(payload?.error ?? "That picture could not be added.");
          noteSaveFailed();
          break;
        }
        next = payload.works;
        setList(next);
      } catch {
        setError("That picture could not be added.");
        noteSaveFailed();
        break;
      }
    }

    setPending(false);
    if (input.current) {
      input.current.value = "";
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this picture from the portfolio?")) {
      return;
    }

    setPending(true);
    setError("");
    const response = await fetch("/api/artwork", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const payload = (await response.json().catch(() => null)) as { works?: CatalogWork[]; error?: string } | null;
    setPending(false);

    if (!response.ok || !payload?.works) {
      setError(payload?.error ?? "That picture could not be removed.");
      noteSaveFailed();
      return;
    }

    setList(payload.works);
  }

  function saveWords(id: string, patch: { title?: string; year?: string; medium?: string }) {
    const next = listRef.current.map((item) => (item.id === id ? { ...item, ...patch } : item));
    listRef.current = next;
    setList(next);
    const work = next.find((item) => item.id === id);
    if (!work) return;
    if (wordTimer.current) window.clearTimeout(wordTimer.current);
    wordTimer.current = window.setTimeout(() => {
      void fetch("/api/artwork", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, title: work.title, year: work.year, medium: work.medium }),
      }).then((response) => {
        if (!response.ok) noteSaveFailed();
      }).catch(() => noteSaveFailed());
    }, 400);
  }

  function move(id: string, ontoId: string) {
    const ordered = portfolioOrder(listRef.current);
    const from = ordered.findIndex((item) => item.id === id);
    const to = ordered.findIndex((item) => item.id === ontoId);
    if (from < 0 || to < 0 || from === to) return;
    const next = ordered.slice();
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    edit?.reorder(next);
  }

  function place(id: string, position: number) {
    const ordered = portfolioOrder(pictures);
    const from = ordered.findIndex((item) => item.id === id);
    const to = Math.min(ordered.length - 1, Math.max(0, position - 1));
    if (from < 0 || from === to) return;
    const next = ordered.slice();
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    edit?.reorder(next);
  }

  const photos = toPhotos(pictures, editing);

  return (
    <div className="flex w-full flex-1 items-stretch">
      <div className="w-[15%] shrink-0 bg-panel" aria-hidden="true" />
      <div className="portfolio-album relative w-[70%] min-w-0 bg-background px-2 py-6 sm:px-4 sm:py-10">
        {editing ? (
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => void addFiles(event.target.files)}
          />
        ) : null}
        {editing && pictures.some((work) => artworkNeedsDetails(work)) ? (
          <p className="pb-4 text-center text-lg font-bold">{copy.needsTitle}: {pictures.filter((work) => artworkNeedsDetails(work)).length}</p>
        ) : null}
        {pictures.length === 0 && !editing ? <p className="py-16 text-center text-lg text-muted">{copy.noPictures}</p> : null}
        <MasonryPhotoAlbum
          photos={photos}
          spacing={4}
          padding={0}
          columns={(width) => (width < 480 ? 1 : width < 900 ? 2 : 3)}
          defaultContainerWidth={albumWidth}
          sizes={{ size: "70vw" }}
          render={{
            link: (props, { photo }) => <Link {...props} {...frameProps(props, photo)} />,
            wrapper: (props, { photo }) => <div {...props} {...frameProps(props, photo)} tabIndex={editing ? 0 : undefined} />,
            image: (props, { photo }) => (
              <Image
                src={String(props.src)}
                alt={props.alt ?? ""}
                width={photo.width}
                height={photo.height}
                sizes="70vw"
                loading={photo.position <= 3 ? "eager" : "lazy"}
                fetchPriority={photo.position <= 2 ? "high" : "auto"}
                style={{
                  position: "absolute",
                  maxWidth: "none",
                  width: `${photo.crop.zoom * 100}%`,
                  height: `${photo.crop.zoom * 100}%`,
                  left: `calc(50% - ${photo.crop.x * photo.crop.zoom * 100}%)`,
                  top: `calc(50% - ${photo.crop.y * photo.crop.zoom * 100}%)`,
                }}
              />
            ),
            extras: (_, { photo }) =>
              editing ? (
                <>
                  <HoverCover photo={photo} />
                  <div
                    className="group/tools absolute inset-0 z-10"
                    draggable
                    onDragStart={(event) => {
                      const target = event.target;
                      if (target instanceof Element && target.closest("button, input, a")) {
                        event.preventDefault();
                        return;
                      }
                      event.dataTransfer.setData("text/plain", photo.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      move(event.dataTransfer.getData("text/plain"), photo.id);
                    }}
                  >
                    <div className="absolute right-2 top-2 z-20">
                      <PositionField value={photo.position} max={photo.count} onCommit={(position) => place(photo.id, position)} />
                    </div>
                    <div className={`absolute left-2 top-2 flex items-center gap-1 rounded-full bg-ink/90 px-2 py-1 ${edit?.selectedId === photo.id ? "opacity-100" : "opacity-0 transition-opacity group-hover/tools:opacity-100"}`}>
                      <button
                        type="button"
                        aria-label={`${copy.cropPicture} ${artworkAlt(photo)}`}
                        onPointerDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          edit?.select(photo.id);
                        }}
                        className="rounded-full px-2 py-1 text-xs font-bold text-muted"
                      >
                        {copy.cropPicture}
                      </button>
                      <button
                        type="button"
                        aria-label={`${copy.deletePicture} ${artworkAlt(photo)}`}
                        disabled={pending}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => void remove(photo.id)}
                        className="rounded-full px-2 py-1 text-xs font-bold text-muted"
                      >
                        {copy.deletePicture}
                      </button>
                      <Link
                        href={`${editHref(`/portfolio/work/${photo.id}`)}?from=${encodeURIComponent("/portfolio")}`}
                        aria-label={`${copy.editPicture} ${artworkAlt(photo)}`}
                        className="grid h-8 w-8 place-items-center rounded-full text-muted"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
                          <path
                            d="M4 16.5V20h3.5L18 9.5 14.5 6 4 16.5zM13.8 6.7l3.5 3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                        </svg>
                      </Link>
                    </div>
                    <div
                      className="absolute inset-x-1 bottom-1 z-20 rounded bg-ink/75 px-2 py-1 text-center text-foreground"
                      onMouseDown={(event) => event.stopPropagation()}
                    >
                      <LiveText as="p" text={photo.title} onCommit={(title) => saveWords(photo.id, { title })} className="block font-display text-xl font-bold" />
                      <LiveText as="p" text={photo.year} onCommit={(year) => saveWords(photo.id, { year })} className="block text-lg font-bold" />
                      <LiveText as="p" text={photo.medium} onCommit={(medium) => saveWords(photo.id, { medium })} className="block text-lg font-bold" />
                      {artworkNeedsDetails(photo) ? <NeedsDetails work={photo} label={copy.needsTitle} /> : null}
                    </div>
                  </div>
                </>
              ) : (
                <HoverCover photo={photo} />
              ),
          }}
        />
        {editing ? (
          <div className="flex justify-center pt-8">
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={pending}
              aria-label={copy.addPicture}
              className="grid h-14 w-14 place-items-center rounded-full bg-muted text-3xl font-bold leading-none text-ink disabled:opacity-60"
            >
              +
            </button>
          </div>
        ) : null}
        {error ? <p className="mt-4 text-lg font-bold text-foreground">{error}</p> : null}
      </div>
      <div className="w-[15%] shrink-0 bg-panel" aria-hidden="true" />
    </div>
  );
}
