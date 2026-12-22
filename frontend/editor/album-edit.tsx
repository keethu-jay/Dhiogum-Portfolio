"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import {
  portfolioOrder,
  thesisBorderOf,
  thesisFrameOf,
  type AlbumSettings,
  type CatalogWork,
  type PictureCrop,
} from "@/backend/artwork";
import { FramedPicture } from "@/frontend/components/framed-picture";
import { cssPaint } from "@/frontend/components/palette";
import { PaletteField } from "@/frontend/components/palette-field";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { ReplacePicture } from "@/frontend/editor/replace-picture";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

function saveArtwork(body: unknown) {
  void fetch("/api/artwork", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((response) => {
    if (!response.ok) noteSaveFailed();
  }).catch(() => noteSaveFailed());
}

type AlbumEditValue = {
  works: CatalogWork[];
  selectedId: string | null;
  select: (id: string) => void;
  close: () => void;
  note: (works: CatalogWork[]) => void;
  listen: (fn: ((works: CatalogWork[]) => void) | null) => void;
  save: (id: string, album: AlbumSettings) => void;
  saveFrame: (frame: { width: number; height: number }, border: { color: string; width: number }) => void;
  copyBorder: (border: { color: string; width: number; padding?: number }) => void;
  reorder: (ordered: CatalogWork[]) => void;
};

const AlbumEditContext = createContext<AlbumEditValue | null>(null);

export function useAlbumEdit() {
  return useContext(AlbumEditContext);
}

/** Shares the portfolio picture list with the side menu. */
export function AlbumEditProvider({ children, initial = [] }: { children: ReactNode; initial?: CatalogWork[] }) {
  const [works, setWorks] = useState<CatalogWork[]>(initial);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const listener = useRef<((works: CatalogWork[]) => void) | null>(null);
  const timer = useRef<number | null>(null);

  function emit(next: CatalogWork[]) {
    queueMicrotask(() => listener.current?.(next));
  }

  const save = useCallback((id: string, album: AlbumSettings) => {
    setWorks((current) => {
      const next = current.map((item) =>
        item.id === id
          ? {
              ...item,
              album: {
                crop: album.crop ?? item.album?.crop,
                frame: album.frame ?? item.album?.frame,
                border: album.border ?? item.album?.border,
              },
            }
          : item,
      );
      emit(next);
      return next;
    });
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      saveArtwork({ id, album });
    }, 400);
  }, []);

  const frameTimer = useRef<number | null>(null);
  const saveFrame = useCallback((frame: { width: number; height: number }, border: { color: string; width: number }) => {
    setWorks((current) => {
      const next = current.map((item) =>
        item.group === "thesis"
          ? {
              ...item,
              album: {
                crop: item.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 },
                frame,
                border,
              },
            }
          : item,
      );
      emit(next);
      return next;
    });
    if (frameTimer.current) window.clearTimeout(frameTimer.current);
    frameTimer.current = window.setTimeout(() => {
      saveArtwork({ thesisFrame: { frame, border } });
    }, 400);
  }, []);

  const copyTimer = useRef<number | null>(null);
  const copyBorder = useCallback((border: { color: string; width: number; padding?: number }) => {
    setWorks((current) => {
      const next = current.map((item) =>
        item.group === "thesis"
          ? {
              ...item,
              album: {
                crop: item.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 },
                frame: item.album?.frame ?? { width: item.width, height: item.height },
                border,
              },
            }
          : item,
      );
      emit(next);
      return next;
    });
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => {
      saveArtwork({ copyBorder: border });
    }, 400);
  }, []);

  const listen = useCallback((fn: ((works: CatalogWork[]) => void) | null) => {
    listener.current = fn;
  }, []);

  const orderTimer = useRef<number | null>(null);
  const reorder = useCallback((ordered: CatalogWork[]) => {
    const orders = ordered.map((item, index) => ({ id: item.id, order: index }));
    const rank = new Map(orders.map((row) => [row.id, row.order]));
    setWorks((current) => {
      const next = current.map((item) => (rank.has(item.id) ? { ...item, order: rank.get(item.id) } : item));
      emit(next);
      return next;
    });
    if (orderTimer.current) window.clearTimeout(orderTimer.current);
    orderTimer.current = window.setTimeout(() => {
      saveArtwork({ orders });
    }, 400);
  }, []);

  const value = useMemo<AlbumEditValue>(
    () => ({
      works,
      selectedId,
      select: setSelectedId,
      close: () => setSelectedId(null),
      note: setWorks,
      listen,
      save,
      saveFrame,
      copyBorder,
      reorder,
    }),
    [copyBorder, listen, reorder, save, saveFrame, selectedId, works],
  );

  return (
    <AlbumEditContext.Provider value={value}>
      {children}
    </AlbumEditContext.Provider>
  );
}

/** A number the person can clear and retype. Arrows still step it. */
function NumberField({
  label,
  value,
  min,
  max,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
}) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  const [seen, setSeen] = useState(value);
  if (!focused && seen !== value) {
    setSeen(value);
    setText(String(value));
  }

  function commitText(raw: string) {
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n)) return;
    const next = Math.min(max, Math.max(min, Math.round(n)));
    if (next === n) onCommit(next);
  }

  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={text}
        aria-label={label}
        className="w-24 rounded-full border border-[#d7d7d7] px-2 py-1"
        onFocus={() => {
          setFocused(true);
        }}
        onChange={(event) => {
          const raw = event.target.value;
          setText(raw);
          commitText(raw);
        }}
        onBlur={() => {
          setFocused(false);
          const n = Number(text);
          if (text.trim() === "" || !Number.isFinite(n)) {
            setText(String(value));
            return;
          }
          const next = Math.min(max, Math.max(min, Math.round(n)));
          setText(String(next));
          onCommit(next);
        }}
      />
    </label>
  );
}

export function clampFocus(value: number, zoom: number) {
  const edge = 0.5 / Math.max(zoom, 1);
  return Math.min(1 - edge, Math.max(edge, value));
}

function FieldSlider({
  label,
  value,
  min,
  max,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <NumberField label={label} value={value} min={min} max={max} onCommit={onCommit} />
      <input type="range" min={min} max={max} value={value} aria-label={`${label} slider`} onChange={(event) => onCommit(Number(event.target.value))} />
    </div>
  );
}

/** Width, height, border, and padding for the chosen thesis picture. */
function ThesisPictureMenu() {
  const edit = useAlbumEdit();
  const { copy } = useSiteCopy();
  const padDrag = useRef<{ x: number; y: number; padding: number } | null>(null);
  if (!edit?.selectedId) return null;
  const found = edit.works.find((item) => item.id === edit.selectedId);
  if (!found) return null;
  const picture = found;
  const frame = thesisFrameOf(picture);
  const border = thesisBorderOf(picture);

  function commit(next: { frame?: AlbumSettings["frame"]; border?: AlbumSettings["border"] }) {
    const nextFrame = next.frame ?? frame;
    const nextBorder = next.border ?? border;
    edit?.save(picture.id, {
      crop: picture.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 },
      frame: nextFrame,
      border: nextBorder,
    });
  }

  function setWidth(width: number) {
    const height = frame.locked ? Math.round((width * picture.height) / Math.max(1, picture.width)) : frame.height;
    commit({ frame: { width, height: Math.min(4000, Math.max(40, height)), locked: frame.locked } });
  }

  function setHeight(height: number) {
    const width = frame.locked ? Math.round((height * picture.width) / Math.max(1, picture.height)) : frame.width;
    commit({ frame: { width: Math.min(4000, Math.max(40, width)), height, locked: frame.locked } });
  }

  return (
    <div className="flex flex-col gap-3 border-b border-[#d7d0c8] pb-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold">This picture</p>
        <button type="button" className="rounded-full px-2 py-1 text-sm" onClick={edit.close} aria-label={copy.closeLabel}>
          ✕
        </button>
      </div>
      <div
        className="relative mx-auto max-w-full"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          padDrag.current = { x: event.clientX, y: event.clientY, padding: border.padding };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = padDrag.current;
          if (!start) return;
          const delta = Math.round((event.clientX - start.x + event.clientY - start.y) / 2);
          commit({ border: { ...border, padding: Math.min(80, Math.max(0, start.padding + delta)) } });
        }}
        onPointerUp={() => {
          padDrag.current = null;
        }}
      >
        <FramedPicture work={picture} maxHeight="12rem" alt="" />
      </div>
      <p className="text-sm" style={{ color: "#5c534c" }}>
        Drag the border to change the padding. Cropping is done on the thumbnail.
      </p>
      <label className="flex items-center justify-between gap-2 text-sm">
        Keep original ratio
        <input
          type="checkbox"
          checked={frame.locked}
          onChange={(event) => commit({ frame: { ...frame, locked: event.target.checked } })}
        />
      </label>
      <FieldSlider label="Width" value={frame.width} min={40} max={4000} onCommit={setWidth} />
      <FieldSlider label="Height" value={frame.height} min={40} max={4000} onCommit={setHeight} />
      <PaletteField label="Border color" value={border.color} onChange={(color) => commit({ border: { ...border, color } })} />
      <FieldSlider label="Border width" value={border.width} min={0} max={40} onCommit={(width) => commit({ border: { ...border, width } })} />
      <FieldSlider label="Padding" value={border.padding} min={0} max={80} onCommit={(padding) => commit({ border: { ...border, padding } })} />
      <button
        type="button"
        className="rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold"
        onClick={() => edit.copyBorder(border)}
      >
        Copy border to all pictures
      </button>
      <ReplacePicture id={picture.id} onReplaced={(works) => edit.note(works)} />
      <button
        type="button"
        className="rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold"
        onClick={() => {
          if (!window.confirm("Remove this picture?")) return;
          void fetch("/api/artwork", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: picture.id }),
          })
            .then(async (response) => {
              const body = (await response.json().catch(() => null)) as { works?: CatalogWork[] } | null;
              if (!response.ok || !body?.works) {
                noteSaveFailed();
                return;
              }
              edit.note(body.works);
              edit.close();
            })
            .catch(() => noteSaveFailed());
        }}
      >
        Delete
      </button>
    </div>
  );
}

/** Page-wide thesis thumbnail ratio and caption placement. */
export function ThesisPageSettings({
  ratio,
  captions,
  onChange,
}: {
  ratio: string;
  captions: string;
  onChange: (patch: { thumbRatio?: string; captions?: string }) => void;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#d7d0c8] pb-4">
      <p className="font-bold">Thesis page</p>
      <label className="flex items-center justify-between gap-2 text-sm">
        Thumbnail shape
        <select
          aria-label="Thumbnail shape"
          value={ratio === "3:2" || ratio === "16:9" ? ratio : "4:3"}
          onChange={(event) => onChange({ thumbRatio: event.target.value })}
          className="rounded-full border border-[#d7d7d7] bg-white px-2 py-1"
        >
          <option value="4:3">4:3</option>
          <option value="3:2">3:2</option>
          <option value="16:9">16:9</option>
        </select>
      </label>
      <label className="flex items-center justify-between gap-2 text-sm">
        Captions
        <select
          aria-label="Captions"
          value={captions === "hover" ? "hover" : "under"}
          onChange={(event) => onChange({ captions: event.target.value })}
          className="rounded-full border border-[#d7d7d7] bg-white px-2 py-1"
        >
          <option value="under">Under each picture</option>
          <option value="hover">On hover</option>
        </select>
      </label>
    </div>
  );
}

/** Crop, zoom, border, and box size for the portfolio picture that was chosen. */
export function AlbumSideMenu({ shared = false }: { shared?: boolean }) {
  const edit = useAlbumEdit();
  const { copy } = useSiteCopy();
  const drag = useRef<{ x: number; y: number; cropX: number; cropY: number } | null>(null);
  if (shared) return <ThesisPictureMenu />;
  if (!edit?.selectedId) return null;

  const found = edit.works.find((item) => item.id === edit.selectedId);
  if (!found) return null;
  const picture = found;

  const crop = picture.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 };
  const frame = picture.album?.frame ?? { width: picture.width, height: picture.height };
  const border = picture.album?.border ?? { color: "line", width: 3 };

  function commit(next: { crop?: PictureCrop; frame?: AlbumSettings["frame"]; border?: AlbumSettings["border"] }) {
    const zoom = Math.min(3, Math.max(1, next.crop?.zoom ?? crop.zoom));
    const nextFrame = next.frame ?? frame;
    const nextBorder = next.border ?? border;
    if (shared && !next.crop) {
      edit?.saveFrame(nextFrame, nextBorder);
      return;
    }
    edit?.save(picture.id, {
      crop: {
        x: clampFocus(next.crop?.x ?? crop.x, zoom),
        y: clampFocus(next.crop?.y ?? crop.y, zoom),
        zoom,
      },
      frame: nextFrame,
      border: nextBorder,
    });
  }

  return (
    <div className="flex flex-col gap-3 border-b border-[#d7d0c8] pb-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold">This picture</p>
        <button type="button" className="rounded-full px-2 py-1 text-sm" onClick={edit.close} aria-label={copy.closeLabel}>
          ✕
        </button>
      </div>
      <div
        className="relative w-full cursor-grab overflow-hidden bg-background active:cursor-grabbing"
        style={{ aspectRatio: `${frame.width} / ${frame.height}`, border: `${border.width}px solid ${cssPaint(border.color, border.color)}` }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, cropX: crop.x, cropY: crop.y };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          const box = event.currentTarget.getBoundingClientRect();
          commit({
            crop: {
              ...crop,
              x: start.cropX - (event.clientX - start.x) / box.width / crop.zoom,
              y: start.cropY - (event.clientY - start.y) / box.height / crop.zoom,
            },
          });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        <img
          src={picture.src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={{
            width: `${crop.zoom * 100}%`,
            height: `${crop.zoom * 100}%`,
            left: `calc(50% - ${crop.x * crop.zoom * 100}%)`,
            top: `calc(50% - ${crop.y * crop.zoom * 100}%)`,
          }}
        />
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Zoom
        <input
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={crop.zoom}
          onChange={(event) => commit({ crop: { ...crop, zoom: Number(event.target.value) } })}
        />
      </label>
      <PaletteField label="Border color" value={border.color} onChange={(color) => commit({ border: { ...border, color } })} />
      <NumberField label="Border width" value={border.width} min={0} max={40} onCommit={(width) => commit({ border: { ...border, width } })} />
      <NumberField label="Box width" value={frame.width} min={40} max={4000} onCommit={(width) => commit({ frame: { ...frame, width } })} />
      <NumberField label="Box height" value={frame.height} min={40} max={4000} onCommit={(height) => commit({ frame: { ...frame, height } })} />
      <ReplacePicture id={picture.id} onReplaced={(works) => edit.note(works)} />
      <button
        type="button"
        className="rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold"
        onClick={() => {
          if (!window.confirm("Remove this picture?")) return;
          void fetch("/api/artwork", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: picture.id }),
          })
            .then(async (response) => {
              const body = (await response.json().catch(() => null)) as { works?: CatalogWork[] } | null;
              if (!response.ok || !body?.works) {
                noteSaveFailed();
                return;
              }
              edit.note(body.works);
              edit.close();
            })
            .catch(() => noteSaveFailed());
        }}
      >
        Delete
      </button>
      <button
        type="button"
        className="rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold"
        onClick={() => commit({ frame: { width: picture.width, height: picture.height } })}
      >
        Fit to the painting
      </button>
      <p className="text-sm" style={{ color: "#5c534c" }}>
        Drag the picture to crop it. Fit to the painting uses the file’s real width and height.
      </p>
    </div>
  );
}

function yearNumber(value: string) {
  const match = value.match(/\d{3,4}/);
  return match ? Number(match[0]) : null;
}

/** A–Z, oldest, newest, and the reverse, for the portfolio grid. */
export function AlbumArrange() {
  const edit = useAlbumEdit();
  if (!edit) return null;
  const pictures = portfolioOrder(edit.works);
  if (pictures.length < 2) return null;

  function apply(next: CatalogWork[]) {
    edit?.reorder(next);
  }

  function byTitle(direction: 1 | -1) {
    apply(
      [...pictures].sort(
        (a, b) => direction * a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) || a.id.localeCompare(b.id),
      ),
    );
  }

  function byYear(direction: 1 | -1) {
    apply(
      [...pictures].sort((a, b) => {
        const left = yearNumber(a.year);
        const right = yearNumber(b.year);
        if (left === null && right === null) return a.title.localeCompare(b.title);
        if (left === null) return 1;
        if (right === null) return -1;
        return direction * (left - right) || a.title.localeCompare(b.title);
      }),
    );
  }

  const button = "rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold";

  return (
    <div className="flex flex-col gap-2 border-b border-[#d7d0c8] pb-4">
      <p className="font-bold">Order</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => byTitle(1)}>
          A–Z
        </button>
        <button type="button" className={button} onClick={() => byTitle(-1)}>
          Z–A
        </button>
        <button type="button" className={button} onClick={() => byYear(1)}>
          Oldest
        </button>
        <button type="button" className={button} onClick={() => byYear(-1)}>
          Newest
        </button>
      </div>
      <p className="text-sm" style={{ color: "#5c534c" }}>
        Each picture has a number. Change it to move that picture.
      </p>
    </div>
  );
}
