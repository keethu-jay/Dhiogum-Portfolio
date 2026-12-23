"use client";

/** Picture add, delete, and crop for the home reel in the editor. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { CatalogWork, PictureCrop } from "@/backend/artwork";
import { shrinkPicture } from "@/frontend/components/shrink-picture";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { ReplacePicture } from "@/frontend/editor/replace-picture";
import { clampFocus } from "@/frontend/editor/clamp-focus";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

type ReelEditValue = {
  works: CatalogWork[];
  ready: boolean;
  selectedId: string | null;
  pending: boolean;
  error: string;
  select: (id: string) => void;
  close: () => void;
  pickFiles: () => void;
  addFiles: (files: FileList | null) => Promise<void>;
  remove: (id: string) => Promise<void>;
  saveCrop: (id: string, crop: PictureCrop) => void;
  saveCaption: (id: string, patch: { title?: string; year?: string; medium?: string }) => void;
  setFocal: (id: string) => void;
};

const ReelEditContext = createContext<ReelEditValue | null>(null);

export function useReelEdit() {
  return useContext(ReelEditContext);
}

/** Picture add, delete, and crop for the home reel in the editor. */
export function ReelEditProvider({ children, initial = [] }: { children: ReactNode; initial?: CatalogWork[] }) {
  const [works, setWorks] = useState<CatalogWork[]>(initial);
  const [ready, setReady] = useState(initial.length > 0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const cropTimer = useRef<number | null>(null);
  const wordTimer = useRef<number | null>(null);
  const worksRef = useRef(works);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    worksRef.current = works;
  }, [works]);

  useEffect(() => {
    let cancel = false;
    fetch("/api/artwork")
      .then((response) => response.json())
      .then((body: { works?: CatalogWork[] }) => {
        if (!cancel && Array.isArray(body.works)) {
          setWorks(body.works);
        }
        if (!cancel) setReady(true);
      })
      .catch(() => {
        if (!cancel) {
          setError("The pictures could not be loaded.");
          setReady(true);
        }
      });

    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (cropTimer.current) window.clearTimeout(cropTimer.current);
    };
  }, []);

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    setPending(true);
    setError("");
    let latest = works;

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
        latest = payload.works;
        setWorks(latest);
      } catch {
        setError("That picture could not be added.");
        noteSaveFailed();
        break;
      }
    }

    setPending(false);
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this picture from the home reel?")) return;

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

    setWorks(payload.works);
    setSelectedId((current) => (current === id ? null : current));
  }

  function saveCaption(id: string, patch: { title?: string; year?: string; medium?: string }) {
    const next = worksRef.current.map((item) => (item.id === id ? { ...item, ...patch } : item));
    worksRef.current = next;
    setWorks(next);
    const work = next.find((item) => item.id === id);
    if (!work) return;
    if (wordTimer.current) window.clearTimeout(wordTimer.current);
    wordTimer.current = window.setTimeout(() => {
      void fetch("/api/artwork", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, title: work.title, year: work.year, medium: work.medium }),
      }).then((response) => {
        if (!response.ok) {
          setError("Not saved yet");
          noteSaveFailed();
        }
      }).catch(() => {
        setError("Not saved yet");
        noteSaveFailed();
      });
    }, 400);
  }

  function setFocal(id: string) {
    // Clicking the starred picture again clears it, so the reel opens on the first picture.
    const starring = worksRef.current.find((item) => item.id === id)?.homeFocal !== true;
    const next = worksRef.current.map((item) => ({ ...item, homeFocal: starring && item.id === id }));
    worksRef.current = next;
    setWorks(next);
    void fetch("/api/artwork", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ homeFocalId: starring ? id : "" }),
    }).then((response) => {
      if (!response.ok) {
        setError("Not saved yet");
        noteSaveFailed();
      }
    }).catch(() => {
      setError("Not saved yet");
      noteSaveFailed();
    });
  }

  function saveCrop(id: string, crop: PictureCrop) {
    setWorks((current) => {
      const next = current.map((item) => (item.id === id ? { ...item, crop } : item));
      worksRef.current = next;
      return next;
    });
    if (cropTimer.current) window.clearTimeout(cropTimer.current);
    cropTimer.current = window.setTimeout(() => {
      void fetch("/api/artwork", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, crop }),
      }).then((response) => {
        if (!response.ok) {
          setError("Not saved yet");
          noteSaveFailed();
        }
      }).catch(() => {
        setError("Not saved yet");
        noteSaveFailed();
      });
    }, 400);
  }

  return (
    <ReelEditContext.Provider
      value={{
        works,
        ready,
        selectedId,
        pending,
        error,
        select: setSelectedId,
        close: () => setSelectedId(null),
        pickFiles: () => input.current?.click(),
        addFiles,
        remove,
        saveCrop,
        saveCaption,
        setFocal,
      }}
    >
      {children}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          void addFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </ReelEditContext.Provider>
  );
}

function Icon({ name, filled }: { name: "add" | "delete" | "crop" | "star"; filled?: boolean }) {
  if (name === "star") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
        <path
          d="M12 3.6l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.9 7.2 18.5l.9-5.4-3.9-3.8 5.4-.8L12 3.6z"
          fill={filled ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const path =
    name === "add"
      ? "M12 5v14M5 12h14"
      : name === "delete"
        ? "M8 7h8M9 7V5h6v2m-7 3v8m4-8v8m4-8v8M6 7h12l-1 13H7L6 7z"
        : "M7 3h4v4M17 21h-4v-4M3 7v4h4M21 17v-4h-4M8 4H4v4M16 20h4v-4M4 16v4h4M20 8V4h-4";

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Small icon row on a hovered picture, or the same actions as labeled buttons. */
export function ReelActions({
  layout,
  pending,
  starred,
  onAdd,
  onDelete,
  onCrop,
  onStar,
}: {
  layout: "icons" | "menu";
  pending: boolean;
  starred?: boolean;
  onAdd: () => void;
  onDelete: () => void;
  onCrop?: () => void;
  onStar?: () => void;
}) {
  const { copy } = useSiteCopy();
  const items = [
    { name: "add" as const, label: copy.addAPicture, run: onAdd, filled: false },
    { name: "delete" as const, label: copy.deleteThisPicture, run: onDelete, filled: false },
    ...(onCrop ? [{ name: "crop" as const, label: copy.cropThisPicture, run: onCrop, filled: false }] : []),
    ...(onStar ? [{ name: "star" as const, label: copy.starThisPicture, run: onStar, filled: starred === true }] : []),
  ];

  if (layout === "icons") {
    return (
      <div className="flex items-center gap-1 rounded-full bg-ink/92 p-1 shadow-lg">
        {items.map((item) => (
          <button
            key={item.name}
            type="button"
            aria-label={item.label}
            title={item.label}
            disabled={pending}
            onPointerDown={(event) => {
              event.stopPropagation();
              if (item.name === "crop") event.preventDefault();
              item.run();
            }}
            aria-pressed={item.name === "star" ? item.filled : undefined}
            className={`grid h-10 w-10 place-items-center rounded-full disabled:opacity-40 ${item.name === "add" ? "editor-ok" : item.name === "delete" ? "editor-danger" : "text-line hover:bg-white/10"}`}
          >
            <Icon name={item.name} filled={item.filled} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => (
        <button
          key={item.name}
          type="button"
          disabled={pending}
          onClick={item.run}
          className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-left text-base font-bold disabled:opacity-40 ${item.name === "add" ? "editor-ok" : item.name === "delete" ? "editor-danger" : "hover:bg-[#f3f3f3]"}`}
        >
          <span className={`grid h-10 w-10 place-items-center rounded-full ${item.name === "add" || item.name === "delete" ? "bg-white/15" : "bg-[#f6f1ea] text-line"}`}>
            <Icon name={item.name} filled={item.filled} />
          </span>
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** Full-size side menu for the picture that was clicked. */
export function ReelSideMenu() {
  const reel = useReelEdit();
  const { copy } = useSiteCopy();
  const drag = useRef<{ x: number; y: number; cropX: number; cropY: number } | null>(null);
  if (!reel || !reel.selectedId) return null;

  const work = reel.works.find((item) => item.id === reel.selectedId);
  if (!work) return null;

  const picture = work;
  const crop = picture.crop ?? { x: 0.5, y: 0.5, zoom: 1 };

  function setCrop(next: PictureCrop) {
    const zoom = Math.min(3, Math.max(1, next.zoom));
    reel?.saveCrop(picture.id, {
      x: clampFocus(next.x, zoom),
      y: clampFocus(next.y, zoom),
      zoom,
    });
  }

  return (
    <div className="flex flex-col gap-3 border-b border-[#d7d0c8] pb-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold">This picture</p>
        <button type="button" className="rounded-full px-2 py-1 text-sm" onClick={reel.close} aria-label={copy.closeLabel}>
          ✕
        </button>
      </div>
      <div
        className="relative w-full cursor-grab overflow-hidden bg-background active:cursor-grabbing"
        style={{ aspectRatio: `${picture.width} / ${picture.height}` }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, cropX: crop.x, cropY: crop.y };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          const box = event.currentTarget.getBoundingClientRect();
          setCrop({
            ...crop,
            x: start.cropX - (event.clientX - start.x) / box.width / crop.zoom,
            y: start.cropY - (event.clientY - start.y) / box.height / crop.zoom,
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
          onChange={(event) => setCrop({ ...crop, zoom: Number(event.target.value) })}
        />
      </label>
      <ReplacePicture id={picture.id} onReplaced={() => window.location.reload()} />
      <button
        type="button"
        disabled={reel.pending}
        aria-pressed={picture.homeFocal === true}
        onClick={() => reel.setFocal(picture.id)}
        className="flex items-center gap-3 rounded-2xl px-3 py-3 text-left text-base font-bold hover:bg-[#f3f3f3] disabled:opacity-40"
      >
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#f6f1ea] text-line">
          <Icon name="star" filled={picture.homeFocal === true} />
        </span>
        {copy.starThisPicture}
      </button>
      <button
        type="button"
        disabled={reel.pending}
        onClick={() => void reel.remove(picture.id)}
        className="editor-danger flex items-center gap-3 rounded-2xl px-3 py-3 text-left text-base font-bold disabled:opacity-40"
      >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/15">
          <Icon name="delete" />
        </span>
        Delete this picture
      </button>
      <p className="text-sm" style={{ color: "#5c534c" }}>
        This is the framing the reel uses. Drag the picture, or use zoom, to change it.
      </p>
      {reel.error ? <p className="text-sm">{reel.error}</p> : null}
    </div>
  );
}
