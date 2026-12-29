"use client";

/** Thesis page: statement on the left, one vertical picture carousel on the right. */
import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { artworkAlt, artworkFacts, portfolioOrder, type CatalogWork } from "@/backend/artwork";
import { FramedPicture } from "@/frontend/components/framed-picture";
import { LiveText } from "@/frontend/components/inline-text";
import { shrinkPicture } from "@/frontend/components/shrink-picture";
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

function padCount(value: number) {
  return String(value).padStart(2, "0");
}

/** Two-word titles split after the first word. Other lengths put the last word on the second line. */
function titleLines(title: string) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return { lead: title.trim(), accent: "" };
  if (words.length === 2) return { lead: words[0] ?? "", accent: words[1] ?? "" };
  return { lead: words.slice(0, -1).join(" "), accent: words[words.length - 1] ?? "" };
}

function typingInField(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

function ThesisTitle({
  title,
  editing,
  onCommit,
}: {
  title: string;
  editing: boolean;
  onCommit?: (value: string) => void;
}) {
  const [live, setLive] = useState(false);
  const lines = titleLines(title);
  const titleClass = "font-display text-[clamp(56px,8.4vw,120px)] font-bold leading-[0.94] tracking-[-0.01em]";

  if (editing && onCommit && live) {
    return (
      <LiveText
        as="h1"
        text={title}
        onCommit={(value) => {
          onCommit(value);
          setLive(false);
        }}
        className={`${titleClass} text-foreground`}
      />
    );
  }

  return (
    <h1
      className={`${titleClass} mb-8`}
      onDoubleClick={() => {
        if (editing && onCommit) setLive(true);
      }}
    >
      <span className="block text-foreground">{lines.lead}</span>
      {lines.accent ? <span className="block text-line">{lines.accent}</span> : null}
    </h1>
  );
}

function Chevron({ up }: { up: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d={up ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Thesis pictures in a vertical carousel beside the statement. */
export function ThesisSlideshow({
  works,
  editing = false,
  title = "Personal Spaces",
  statement,
  onLabel,
}: {
  works?: CatalogWork[];
  editing?: boolean;
  title?: string;
  statement?: ReactNode;
  onLabel?: (patch: { title?: string }) => void;
}) {
  const edit = useAlbumEdit();
  const { copy } = useSiteCopy();
  const [list, setList] = useState<CatalogWork[]>(() => thesisList(works ?? []));
  const workKey = (works ?? []).map((item) => `${item.id}\t${item.title}\t${item.medium}\t${item.year}\t${item.src}`).join("|");
  const [seenWorks, setSeenWorks] = useState(workKey);
  if (works && seenWorks !== workKey) {
    setSeenWorks(workKey);
    setList(thesisList(works));
  }
  const urlPicture = useSyncExternalStore(subscribePicture, pictureFromUrl, () => null);
  const urlIndex = urlPicture ? list.findIndex((item) => item.id === urlPicture) : -1;
  const [picked, setPicked] = useState<number | null>(null);
  const index = picked ?? (urlIndex >= 0 ? urlIndex : 0);
  const indexRef = useRef(index);
  const work = list[index] ?? list[0];
  const many = list.length > 1;
  const panel = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const wordTimer = useRef<number | null>(null);
  const touchY = useRef<number | null>(null);
  const hover = useRef(false);
  const focused = useRef(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const dragId = useRef<string | null>(null);
  const facts = work ? artworkFacts(work) : null;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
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
    edit.note(works ?? list);
  }, [edit, editing, list, works]);

  useEffect(() => {
    if (!editing || !edit) return;
    edit.listen((next) => setList(thesisList(next)));
    return () => edit.listen(null);
  }, [edit, editing]);

  function writePicture(id: string) {
    if (editing) return;
    const url = new URL(window.location.href);
    url.searchParams.set("picture", id);
    window.history.replaceState(null, "", url);
    notifyPicture();
  }

  function showIndex(next: number) {
    if (list.length === 0) return;
    const wrapped = (next + list.length) % list.length;
    setPicked(wrapped);
    const item = list[wrapped];
    if (item) writePicture(item.id);
  }

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    if (!many || reduceMotion) return;
    const timer = window.setInterval(() => {
      if (hover.current || focused.current) return;
      const next = (indexRef.current + 1) % list.length;
      setPicked(next);
      const item = list[next];
      if (!item || editing) return;
      const url = new URL(window.location.href);
      url.searchParams.set("picture", item.id);
      window.history.replaceState(null, "", url);
      notifyPicture();
    }, 6000);
    return () => window.clearInterval(timer);
  }, [editing, list, many, reduceMotion]);

  useEffect(() => {
    const next = list[(index + 1) % Math.max(list.length, 1)];
    if (!next) return;
    const image = new window.Image();
    image.src = next.src;
  }, [index, list]);

  function saveWords(id: string, patch: { title?: string; year?: string; medium?: string }) {
    const next = list.map((item) => (item.id === id ? { ...item, ...patch } : item));
    setList(next);
    const item = next.find((entry) => entry.id === id);
    if (!item) return;
    if (wordTimer.current) window.clearTimeout(wordTimer.current);
    wordTimer.current = window.setTimeout(() => {
      void fetch("/api/artwork", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, title: item.title, year: item.year, medium: item.medium }),
      })
        .then((response) => {
          if (!response.ok) noteSaveFailed();
        })
        .catch(() => noteSaveFailed());
    }, 400);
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

  async function replaceFile(file: File | undefined) {
    if (!file || !work) return;
    setPending(true);
    setError("");
    try {
      const shrunk = await shrinkPicture(file);
      const body = new FormData();
      body.set("file", shrunk.file);
      body.set("width", String(shrunk.width));
      body.set("height", String(shrunk.height));
      body.set("replaceId", work.id);
      const response = await fetch("/api/artwork", { method: "POST", body });
      const payload = (await response.json().catch(() => null)) as { works?: CatalogWork[]; error?: string } | null;
      if (!response.ok || !payload?.works) {
        setError(payload?.error ?? "The picture could not be stored. It is still here so you can try again.");
        noteSaveFailed();
      } else {
        setList(thesisList(payload.works));
        edit?.note(payload.works);
      }
    } catch {
      setError("The picture could not be stored. It is still here so you can try again.");
      noteSaveFailed();
    }
    setPending(false);
    if (replaceInput.current) replaceInput.current.value = "";
  }

  async function removeCurrent() {
    if (!work) return;
    if (!window.confirm("Remove this picture?")) return;
    setPending(true);
    const response = await fetch("/api/artwork", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: work.id }),
    });
    const payload = (await response.json().catch(() => null)) as { works?: CatalogWork[]; error?: string } | null;
    setPending(false);
    if (!response.ok || !payload?.works) {
      setError(payload?.error ?? "That picture could not be removed.");
      noteSaveFailed();
      return;
    }
    const next = thesisList(payload.works);
    setList(next);
    setPicked(0);
    edit?.note(payload.works);
    edit?.close();
  }

  function reorderThumbs(fromId: string, ontoId: string) {
    const thesis = thesisList(edit?.works ?? list);
    const from = thesis.findIndex((item) => item.id === fromId);
    const to = thesis.findIndex((item) => item.id === ontoId);
    if (from < 0 || to < 0 || from === to) return;
    const nextThesis = thesis.slice();
    const [item] = nextThesis.splice(from, 1);
    if (!item) return;
    nextThesis.splice(to, 0, item);
    const all = portfolioOrder(edit?.works ?? list);
    const thesisIds = new Set(nextThesis.map((entry) => entry.id));
    let cursor = 0;
    const merged = all.map((entry) => (thesisIds.has(entry.id) ? (nextThesis[cursor++] as CatalogWork) : entry));
    edit?.reorder(merged);
    setList(nextThesis);
  }

  function onPanelKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!many || typingInField(event.target)) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      showIndex(index - 1);
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      showIndex(index + 1);
    }
  }

  function swipeEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = touchY.current;
    touchY.current = null;
    const end = event.changedTouches[0]?.clientY;
    if (start == null || end == null || !many) return;
    const dy = end - start;
    if (Math.abs(dy) < 40) return;
    showIndex(dy < 0 ? index + 1 : index - 1);
  }

  const pictureHref = work ? `/portfolio/work/${work.id}?from=${encodeURIComponent("/portfolio/thesis")}` : "";
  const showPanel = list.length > 0;

  return (
    <section className="thesis-page bg-background" data-thesis-page="">
      <div className={`thesis-hero ${showPanel ? "" : "thesis-hero-solo"}`}>
        <div className="min-w-0">
          <ThesisTitle title={title} editing={editing} onCommit={onLabel ? (value) => onLabel({ title: value }) : undefined} />
          <div className="thesis-rule" />
          {statement}
        </div>
        {showPanel && work && facts ? (
          <div
            ref={panel}
            className="thesis-panel"
            tabIndex={0}
            onKeyDown={onPanelKey}
            onFocus={() => {
              focused.current = true;
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) focused.current = false;
            }}
          >
            <div className="thesis-head" aria-live="polite">
              {editing ? (
                <LiveText
                  as="h2"
                  text={facts.title || work.title}
                  onCommit={(value) => saveWords(work.id, { title: value })}
                  className="thesis-picture-title"
                />
              ) : facts.title ? (
                <>
                  <h2 className="thesis-picture-title thesis-title-desktop">{facts.title}</h2>
                  <Link href={pictureHref} className="thesis-picture-title thesis-title-phone">
                    {facts.title}
                  </Link>
                </>
              ) : (
                <h2 className="sr-only">{copy.artworkFallback}</h2>
              )}
              {many ? (
                <p className="thesis-count">
                  {padCount(index + 1)} / {padCount(list.length)}
                </p>
              ) : null}
            </div>
            <div
              ref={frame}
              className="thesis-frame"
              aria-roledescription="carousel"
              aria-label={copy.carouselLabel}
              onMouseEnter={() => {
                hover.current = true;
              }}
              onMouseLeave={() => {
                hover.current = false;
              }}
              onTouchStart={(event) => {
                touchY.current = event.changedTouches[0]?.clientY ?? null;
              }}
              onTouchEnd={swipeEnd}
            >
              <div
                className="thesis-track"
                style={{
                  transform: `translateY(-${index * 100}%)`,
                  transition: reduceMotion ? "none" : "transform 500ms ease",
                }}
              >
                {list.map((item, itemIndex) => (
                  <div key={item.id} className="thesis-slide" aria-hidden={itemIndex !== index}>
                    <Image
                      src={item.src}
                      alt=""
                      width={80}
                      height={80}
                      sizes="80px"
                      aria-hidden="true"
                      className="thesis-backdrop"
                    />
                    {editing ? (
                      <button
                        type="button"
                        className="thesis-picture-hit"
                        aria-label={`${copy.editPicture} ${artworkAlt(item)}`}
                        onClick={() => {
                          showIndex(itemIndex);
                          edit?.select(item.id);
                        }}
                      >
                        <FramedPicture work={item} fit capTwice maxWidth="100%" maxHeight="100%" />
                      </button>
                    ) : (
                      <div className="thesis-picture-hit">
                        <FramedPicture work={item} fit capTwice maxWidth="100%" maxHeight="100%" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {many ? (
                <>
                  <button
                    type="button"
                    className="thesis-nav thesis-nav-up"
                    aria-label={copy.previousPicture}
                    onClick={() => showIndex(index - 1)}
                  >
                    <span className="thesis-nav-face">
                      <Chevron up />
                    </span>
                  </button>
                  <button
                    type="button"
                    className="thesis-nav thesis-nav-down"
                    aria-label={copy.nextPicture}
                    onClick={() => showIndex(index + 1)}
                  >
                    <span className="thesis-nav-face">
                      <Chevron up={false} />
                    </span>
                  </button>
                  <div className="thesis-dots">
                    {list.map((item, itemIndex) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-label={artworkAlt(item)}
                        aria-current={itemIndex === index ? "true" : undefined}
                        className="thesis-dot-hit"
                        onClick={() => showIndex(itemIndex)}
                      >
                        <span className={`thesis-dot ${itemIndex === index ? "thesis-dot-on" : ""}`} />
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
            <div className="thesis-facts" aria-live="polite">
              {facts.medium || editing ? (
                <div className="thesis-fact">
                  <small>{copy.mediumField}</small>
                  {editing ? (
                    <LiveText as="p" text={work.medium} onCommit={(value) => saveWords(work.id, { medium: value })} className="thesis-fact-value" />
                  ) : (
                    <span>{facts.medium}</span>
                  )}
                </div>
              ) : null}
              {facts.year || editing ? (
                <div className="thesis-fact">
                  <small>{copy.yearField}</small>
                  {editing ? (
                    <LiveText as="p" text={work.year} onCommit={(value) => saveWords(work.id, { year: value })} className="thesis-fact-value" />
                  ) : (
                    <span>{facts.year}</span>
                  )}
                </div>
              ) : null}
              {!editing ? (
                <Link href={pictureHref} className="thesis-open">
                  {copy.openPicturePage}
                </Link>
              ) : null}
            </div>
            {editing ? (
              <div className="thesis-editor-tools">
                <div className="thesis-thumbs">
                  {list.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      aria-label={artworkAlt(item)}
                      aria-pressed={item.id === work.id}
                      className={`thesis-thumb ${item.id === work.id ? "thesis-thumb-on" : ""}`}
                      onClick={() => {
                        const next = list.findIndex((entry) => entry.id === item.id);
                        if (next >= 0) showIndex(next);
                        edit?.select(item.id);
                      }}
                      onDragStart={() => {
                        dragId.current = item.id;
                      }}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        if (dragId.current) reorderThumbs(dragId.current, item.id);
                        dragId.current = null;
                      }}
                    >
                      <Image src={item.src} alt="" width={72} height={56} sizes="72px" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
                <div className="thesis-editor-actions">
                  <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void addFiles(event.target.files)} />
                  <button type="button" className="editor-ok rounded-full px-4 py-2 font-display text-lg font-bold" onClick={() => input.current?.click()} disabled={pending}>
                    {copy.addPicture}
                  </button>
                  <input
                    ref={replaceInput}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => void replaceFile(event.target.files?.[0])}
                  />
                  <button type="button" className="rounded-full border border-[#d7d7d7] px-4 py-2 text-sm font-bold" onClick={() => replaceInput.current?.click()} disabled={pending}>
                    Replace
                  </button>
                  <button type="button" className="editor-danger rounded-full px-4 py-2 text-sm font-bold" onClick={() => void removeCurrent()} disabled={pending}>
                    {copy.deletePicture}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : editing ? (
          <div className="flex justify-start pt-4">
            <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void addFiles(event.target.files)} />
            <button type="button" className="editor-ok rounded-full px-4 py-2 font-display text-lg font-bold" onClick={() => input.current?.click()} disabled={pending}>
              {copy.addPicture}
            </button>
          </div>
        ) : null}
      </div>
      {error ? <p className="px-6 pb-8 text-center text-lg font-bold">{error}</p> : null}
    </section>
  );
}
