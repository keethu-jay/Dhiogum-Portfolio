"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { portfolioOrder, type AlbumSettings, type CatalogWork, type PictureCrop } from "@/backend/artwork";
import { ReplacePicture } from "@/frontend/editor/replace-picture";

type AlbumEditValue = {
  works: CatalogWork[];
  selectedId: string | null;
  select: (id: string) => void;
  close: () => void;
  note: (works: CatalogWork[]) => void;
  listen: (fn: ((works: CatalogWork[]) => void) | null) => void;
  save: (id: string, album: AlbumSettings) => void;
  saveFrame: (frame: { width: number; height: number }, border: { color: string; width: number }) => void;
  reorder: (ordered: CatalogWork[]) => void;
};

const AlbumEditContext = createContext<AlbumEditValue | null>(null);

export function useAlbumEdit() {
  return useContext(AlbumEditContext);
}

/** Shares the portfolio picture list with the side menu. */
export function AlbumEditProvider({ children }: { children: ReactNode }) {
  const [works, setWorks] = useState<CatalogWork[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const listener = useRef<((works: CatalogWork[]) => void) | null>(null);
  const timer = useRef<number | null>(null);

  const save = useCallback((id: string, album: AlbumSettings) => {
    setWorks((current) => {
      const next = current.map((item) => (item.id === id ? { ...item, album } : item));
      listener.current?.(next);
      return next;
    });
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void fetch("/api/artwork", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, album }),
      });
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
      listener.current?.(next);
      return next;
    });
    if (frameTimer.current) window.clearTimeout(frameTimer.current);
    frameTimer.current = window.setTimeout(() => {
      void fetch("/api/artwork", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thesisFrame: { frame, border } }),
      });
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
      listener.current?.(next);
      return next;
    });
    if (orderTimer.current) window.clearTimeout(orderTimer.current);
    orderTimer.current = window.setTimeout(() => {
      void fetch("/api/artwork", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orders }),
      });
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
      reorder,
    }),
    [listen, reorder, save, saveFrame, selectedId, works],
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

/** Crop, zoom, border, and box size for the portfolio picture that was chosen. */
export function AlbumSideMenu({ shared = false }: { shared?: boolean }) {
  const edit = useAlbumEdit();
  const drag = useRef<{ x: number; y: number; cropX: number; cropY: number } | null>(null);
  if (!edit?.selectedId) return null;

  const found = edit.works.find((item) => item.id === edit.selectedId);
  if (!found) return null;
  const picture = found;

  const crop = picture.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 };
  const frame = picture.album?.frame ?? { width: picture.width, height: picture.height };
  const border = picture.album?.border ?? { color: "#C9864A", width: 3 };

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
        <button type="button" className="rounded-full px-2 py-1 text-sm" onClick={edit.close} aria-label="Close">
          ✕
        </button>
      </div>
      <div
        className="relative w-full cursor-grab overflow-hidden bg-[#150c0c] active:cursor-grabbing"
        style={{ aspectRatio: `${frame.width} / ${frame.height}`, border: `${border.width}px solid ${border.color}` }}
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
      <label className="flex items-center gap-2 text-sm">
        Border color
        <input
          type="color"
          value={border.color}
          onChange={(event) => commit({ border: { ...border, color: event.target.value } })}
          className="h-8 w-8 cursor-pointer rounded-full border border-[#d7d7d7] bg-transparent p-0"
        />
        <input
          value={border.color}
          onChange={(event) => {
            const color = event.target.value;
            if (/^#[0-9a-fA-F]{6}$/.test(color)) commit({ border: { ...border, color } });
          }}
          className="w-24 rounded-full border border-[#d7d7d7] px-2 py-1 font-mono text-sm"
          aria-label="Border color hex"
        />
      </label>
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
            .then((response) => response.json())
            .then((body: { works?: CatalogWork[] }) => {
              if (body.works) {
                edit.note(body.works);
                edit.close();
              }
            });
        }}
      >
        Delete
      </button>
      {shared ? (
        <>
          <button
            type="button"
            className="rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold"
            onClick={() => edit.saveFrame({ width: picture.width, height: picture.height }, border)}
          >
            Use this picture&apos;s shape for all
          </button>
          <button
            type="button"
            className="rounded-full border border-[#d7d7d7] px-3 py-2 text-sm font-bold"
            onClick={() => commit({ crop: { x: 0.5, y: 0.5, zoom: 1 } })}
          >
            Reset crop
          </button>
          <p className="text-sm" style={{ color: "#5c534c" }}>
            Drag the picture inside the frame to crop it. The frame size and border are the same for every thesis picture.
          </p>
        </>
      ) : (
        <>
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
        </>
      )}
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
