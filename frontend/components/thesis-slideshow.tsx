"use client";

/** Thesis pictures in a landscape grid. A click opens the whole picture. */
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import {
  artworkAlt,
  artworkFacts,
  portfolioOrder,
  readThesisRatio,
  thesisFocus,
  thesisRatioSize,
  type CatalogWork,
  type ThesisThumbRatio,
} from "@/backend/artwork";
import { LiveText } from "@/frontend/components/inline-text";
import { shrinkPicture } from "@/frontend/components/shrink-picture";
import { ThesisLightbox } from "@/frontend/components/thesis-lightbox";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { useAlbumEdit } from "@/frontend/editor/album-edit";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

function thesisList(works: CatalogWork[]) {
  return portfolioOrder(works.filter((item) => item.group === "thesis"));
}

function pictureFromUrl() {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("picture");
}

function subscribePicture(onStoreChange: () => void) {
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("thesis-picture", onStoreChange);
  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("thesis-picture", onStoreChange);
  };
}

function notifyPicture() {
  window.dispatchEvent(new Event("thesis-picture"));
}

/** Title in the display font, then medium and year on one muted line. */
function Caption({ work }: { work: CatalogWork }) {
  const facts = artworkFacts(work);
  const line = [facts.medium, facts.year].filter(Boolean).join(" · ");
  if (!facts.title && !line) return null;

  return (
    <div className="px-1 pt-3 text-center">
      {facts.title ? <p className="font-display text-lg font-bold text-foreground sm:text-xl">{facts.title}</p> : null}
      {line ? <p className="mt-1 text-base text-muted">{line}</p> : null}
    </div>
  );
}

/** Thesis pictures in a landscape grid. A click opens the whole picture. */
export function ThesisSlideshow({
  works,
  editing = false,
  kicker = "THESIS",
  title = "Personal Spaces",
  thumbRatio,
  statement,
  onLabel,
}: {
  works?: CatalogWork[];
  editing?: boolean;
  kicker?: string;
  title?: string;
  thumbRatio?: ThesisThumbRatio | string;
  captions?: string;
  statement?: ReactNode;
  onLabel?: (patch: { kicker?: string; title?: string }) => void;
}) {
  const edit = useAlbumEdit();
  const { copy } = useSiteCopy();
  const [list, setList] = useState<CatalogWork[]>(() => thesisList(works ?? []));
  const workKey = (works ?? []).map((item) => `${item.id}\t${item.title}\t${item.src}\t${item.album?.crop?.x}\t${item.album?.crop?.y}`).join("|");
  const [seenWorks, setSeenWorks] = useState(workKey);
  if (works && seenWorks !== workKey) {
    setSeenWorks(workKey);
    setList(thesisList(works));
  }
  const ratio = readThesisRatio(thumbRatio);
  const size = thesisRatioSize(ratio);
  const urlPicture = useSyncExternalStore(subscribePicture, pictureFromUrl, () => null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const openId = pickedId ?? (urlPicture && list.some((item) => item.id === urlPicture) ? urlPicture : null);
  const openIndex = openId ? list.findIndex((item) => item.id === openId) : -1;

  useEffect(() => {
    function onPop() {
      setPickedId(null);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (works) return;

    let cancel = false;
    fetch("/api/artwork")
      .then((response) => response.json())
      .then((body: { works?: CatalogWork[] }) => {
        if (!cancel && Array.isArray(body.works)) setList(thesisList(body.works));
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
    edit.listen((next) => setList(thesisList(next)));
    return () => edit.listen(null);
  }, [edit, editing]);

  function openPicture(id: string, node: HTMLElement | null) {
    opener.current = node;
    setPickedId(id);
    if (editing) return;
    const url = new URL(window.location.href);
    url.searchParams.set("picture", id);
    window.history.pushState({ thesisLightbox: id }, "", url);
    notifyPicture();
  }

  function closePicture() {
    setPickedId(null);
    opener.current?.focus();
    if (editing) return;
    if (window.history.state && typeof window.history.state === "object" && "thesisLightbox" in window.history.state) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    if (!url.searchParams.has("picture")) return;
    url.searchParams.delete("picture");
    window.history.replaceState(null, "", url);
    notifyPicture();
  }

  function showIndex(next: number) {
    const work = list[next];
    if (!work) return;
    setPickedId(work.id);
    if (editing) return;
    const url = new URL(window.location.href);
    url.searchParams.set("picture", work.id);
    window.history.replaceState(window.history.state, "", url);
    notifyPicture();
  }

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setPending(true);
    setError("");
    for (const file of files) {
      try {
        const shrunk = await shrinkPicture(file);
        const body = new FormData();
        body.set("file", shrunk.file);
        body.set("width", String(shrunk.width));
        body.set("height", String(shrunk.height));
        body.set("group", "thesis");
        const response = await fetch("/api/artwork", { method: "POST", body });
        const payload = (await response.json().catch(() => null)) as { works?: CatalogWork[]; error?: string } | null;
        if (!response.ok || !payload?.works) {
          setError(payload?.error ?? "That picture could not be added.");
          noteSaveFailed();
          break;
        }
        setList(thesisList(payload.works));
        edit?.note(payload.works);
      } catch {
        setError("That picture could not be added.");
        noteSaveFailed();
        break;
      }
    }
    setPending(false);
    if (input.current) input.current.value = "";
  }

  const drag = useRef<{ id: string; x: number; y: number; cropX: number; cropY: number; moved: boolean; width: number; height: number } | null>(null);

  function startFocus(work: CatalogWork, event: ReactPointerEvent<HTMLButtonElement>) {
    if (!editing || !edit || event.button !== 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    const focus = thesisFocus(work);
    drag.current = { id: work.id, x: event.clientX, y: event.clientY, cropX: focus.x, cropY: focus.y, moved: false, width: box.width, height: box.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveFocus(work: CatalogWork, event: ReactPointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== work.id) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 4) return;
    start.moved = true;
    const x = Math.min(1, Math.max(0, start.cropX - (event.clientX - start.x) / start.width));
    const y = Math.min(1, Math.max(0, start.cropY - (event.clientY - start.y) / start.height));
    edit?.save(work.id, {
      crop: { x, y, zoom: work.album?.crop?.zoom ?? 1 },
    });
  }

  function endFocus(work: CatalogWork) {
    const start = drag.current;
    drag.current = null;
    if (start && !start.moved) edit?.select(work.id);
  }

  return (
    <section className="bg-background pb-8">
      <div className="flex w-[min(26rem,62%)] items-center justify-center bg-muted py-3 sm:py-4">
        {editing && onLabel ? (
          <LiveText as="p" text={kicker} onCommit={(value) => onLabel({ kicker: value })} className="font-display text-2xl font-bold tracking-wide text-ink sm:text-3xl" />
        ) : (
          <p className="font-display text-2xl font-bold tracking-wide text-ink sm:text-3xl">{kicker}</p>
        )}
      </div>
      <div className="mt-8 flex items-center gap-4 px-4 sm:mt-10 sm:gap-6 sm:px-8">
        <span className="h-[3px] flex-1 bg-[var(--rule)]" />
        {editing && onLabel ? (
          <LiveText as="h1" text={title} onCommit={(value) => onLabel({ title: value })} className="shrink-0 text-center font-display text-3xl font-bold sm:text-5xl" />
        ) : (
          <h1 className="shrink-0 text-center font-display text-3xl font-bold sm:text-5xl">{title}</h1>
        )}
        <span className="h-[3px] flex-1 bg-[var(--rule)]" />
      </div>
      {statement ? <div className="mx-auto w-full max-w-3xl px-4">{statement}</div> : null}
      {list.length === 0 && !editing ? <p className="px-4 pt-10 text-center text-lg text-muted">{copy.noPictures}</p> : null}
      {list.length === 0 ? (
        editing ? (
          <div className="flex justify-center pt-10">
            <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void addFiles(event.target.files)} />
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={pending}
              className="editor-ok rounded-full px-4 py-2 font-display text-lg font-bold"
            >
              {copy.addPicture}
            </button>
          </div>
        ) : null
      ) : (
        <div data-thesis-grid="" className="mx-auto mt-10 grid w-full max-w-6xl grid-cols-1 gap-6 px-4 @md:grid-cols-2 @lg:grid-cols-3">
          {list.map((work) => {
            const focus = thesisFocus(work);
            const selected = editing && edit?.selectedId === work.id;
            const thumb = (
              <span
                className="relative block w-full overflow-hidden border-2 border-panel bg-panel"
                style={{ aspectRatio: `${size.width} / ${size.height}` }}
              >
                <Image
                  src={work.src}
                  alt={artworkAlt(work)}
                  width={work.width}
                  height={work.height}
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  loading={list.indexOf(work) === 0 ? "eager" : "lazy"}
                  fetchPriority={list.indexOf(work) === 0 ? "high" : "auto"}
                  draggable={false}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: `${focus.x * 100}% ${focus.y * 100}%` }}
                />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                  <span className="font-display text-2xl font-bold text-foreground">View</span>
                </span>
              </span>
            );

            return (
              <figure key={work.id} className="group min-w-0 transition-transform duration-200 hover:-translate-y-1">
                {editing ? (
                  <button
                    type="button"
                    aria-label={`${copy.editPicture} ${artworkAlt(work)}`}
                    aria-pressed={selected}
                    className={`block w-full cursor-grab text-left active:cursor-grabbing ${selected ? "outline outline-[3px] outline-line" : ""}`}
                    onPointerDown={(event) => startFocus(work, event)}
                    onPointerMove={(event) => moveFocus(work, event)}
                    onPointerUp={() => endFocus(work)}
                    onDoubleClick={(event) => openPicture(work.id, event.currentTarget)}
                  >
                    {thumb}
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={`${copy.openPicture} ${artworkAlt(work)}`}
                    className="block w-full text-left"
                    onClick={(event) => openPicture(work.id, event.currentTarget)}
                  >
                    {thumb}
                  </button>
                )}
                <Caption work={work} />
              </figure>
            );
          })}
        </div>
      )}
      {editing && list.length > 0 ? (
        <div className="flex justify-center pt-8">
          <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void addFiles(event.target.files)} />
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={pending}
            aria-label={copy.addPicture}
            className="editor-ok grid h-14 w-14 place-items-center rounded-full text-3xl font-bold leading-none disabled:opacity-60"
          >
            +
          </button>
        </div>
      ) : null}
      {error ? <p className="mt-4 text-center text-lg font-bold">{error}</p> : null}
      {openIndex >= 0 ? <ThesisLightbox works={list} index={openIndex} onClose={closePicture} onIndex={showIndex} /> : null}
    </section>
  );
}
