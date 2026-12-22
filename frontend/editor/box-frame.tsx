"use client";

/** Drag and resize handles for a text box on the editor board. */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

export type BoxGeom = { x: number; y: number; width: number; height: number };
type Corner = "nw" | "ne" | "sw" | "se";

const minWidth = 160;
const minHeight = 80;

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

function measure(node: HTMLElement): BoxGeom {
  const main = node.closest("main");
  const scale = node.offsetWidth > 0 ? node.getBoundingClientRect().width / node.offsetWidth : 1;
  const from = main?.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  const left = from ? (rect.left - from.left) / scale : node.offsetLeft;
  const top = from ? (rect.top - from.top) / scale : node.offsetTop;
  return {
    x: Math.round(left),
    y: Math.round(top),
    width: Math.round(node.offsetWidth),
    height: Math.round(node.offsetHeight),
  };
}

function moved(start: BoxGeom, kind: "move" | Corner, dx: number, dy: number): BoxGeom {
  let width = start.width;
  let height = start.height;
  if (kind === "se" || kind === "ne") width = start.width + dx;
  if (kind === "sw" || kind === "nw") width = start.width - dx;
  if (kind === "se" || kind === "sw") height = start.height + dy;
  if (kind === "ne" || kind === "nw") height = start.height - dy;
  if (kind !== "move") {
    width = clamp(width, minWidth, 1100);
    height = clamp(height, minHeight, 1400);
  }
  const x = kind === "move" ? start.x + dx : kind === "sw" || kind === "nw" ? start.x + (start.width - width) : start.x;
  const y = kind === "move" ? start.y + dy : kind === "ne" || kind === "nw" ? start.y + (start.height - height) : start.y;
  return {
    x: Math.round(clamp(x, 0, 1180)),
    y: Math.round(clamp(y, 0, 2400)),
    width: Math.round(width),
    height: Math.round(height),
  };
}

const corners: { name: Corner; className: string; cursor: string; label: string }[] = [
  { name: "nw", className: "left-0 top-0", cursor: "nwse-resize", label: "Drag the top left corner" },
  { name: "ne", className: "right-0 top-0", cursor: "nesw-resize", label: "Drag the top right corner" },
  { name: "sw", className: "bottom-0 left-0", cursor: "nesw-resize", label: "Drag the bottom left corner" },
  { name: "se", className: "bottom-0 right-0", cursor: "nwse-resize", label: "Drag the bottom right corner" },
];

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path d="M8 7h8M9 7V5h6v2m-7 3v8m4-8v8m4-8v8M6 7h12l-1 13H7L6 7z" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** White bar to drag, a trash icon to delete, and corners only while this box is selected. */
export function BoxFrame({
  placed,
  onChange,
  selected,
  onSelect,
  onRemove,
  toolbar,
  children,
  background,
  color,
}: {
  placed: BoxGeom | null;
  onChange: (next: BoxGeom) => void;
  selected: boolean;
  onSelect: () => void;
  onRemove?: () => void;
  toolbar?: ReactNode;
  children: ReactNode;
  background?: string;
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const liveRef = useRef<BoxGeom | null>(placed);
  const [live, setLive] = useState<BoxGeom | null>(placed);
  const [moving, setMoving] = useState(false);
  const [seen, setSeen] = useState(placed);

  useEffect(() => {
    liveRef.current = live;
  }, [live]);

  const same =
    seen === placed ||
    (seen !== null &&
      placed !== null &&
      seen.x === placed.x &&
      seen.y === placed.y &&
      seen.width === placed.width &&
      seen.height === placed.height);
  if (!moving && !same) {
    setSeen(placed);
    setLive(placed);
  }

  function track(kind: "move" | Corner, event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    event.stopPropagation();
    onSelect();
    const node = ref.current;
    if (!node) return;
    const pointerId = event.pointerId;
    const scale = node.offsetWidth > 0 ? node.getBoundingClientRect().width / node.offsetWidth : 1;
    const origin = { x: event.clientX, y: event.clientY, frame: live ?? measure(node) };
    let active = false;

    function onMove(move: PointerEvent) {
      if (move.pointerId !== pointerId) return;
      const dx = (move.clientX - origin.x) / scale;
      const dy = (move.clientY - origin.y) / scale;
      if (!active) {
        if (Math.hypot(move.clientX - origin.x, move.clientY - origin.y) < 3) return;
        active = true;
        dragging.current = true;
        setMoving(true);
      }
      move.preventDefault();
      const next = moved(origin.frame, kind, dx, dy);
      liveRef.current = next;
      setLive(next);
    }

    function onUp(up: PointerEvent) {
      if (up.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      dragging.current = false;
      setMoving(false);
      if (active && liveRef.current) onChange(liveRef.current);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const box = live ?? placed;
  const absolute = box !== null && (placed !== null || moving || live !== placed);

  return (
    <div
      ref={ref}
      data-move-box=""
      {...(absolute ? { "data-text-box": "" } : {})}
      className={`${absolute ? "absolute z-30" : "relative"} flex flex-col`}
      style={{
        left: absolute ? box?.x : undefined,
        top: absolute ? box?.y : undefined,
        width: absolute ? box?.width : undefined,
        height: absolute ? box?.height : undefined,
        background,
        color,
        outline: selected ? "2px solid var(--line)" : undefined,
      }}
      onPointerDown={(event) => {
        if (event.target instanceof Element && event.target.closest("[data-box-control]")) return;
        onSelect();
      }}
    >
      <div
        className="flex h-8 shrink-0 cursor-grab items-center gap-2 bg-white px-2 text-xs font-bold text-[#181818] active:cursor-grabbing"
        onPointerDown={(event) => track("move", event)}
      >
        {onRemove ? (
          <button
            type="button"
            aria-label="Delete"
            data-box-control=""
            className="grid h-6 w-6 place-items-center"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onRemove}
          >
            <TrashIcon />
          </button>
        ) : null}
        {toolbar}
      </div>
      <div className={`min-h-0 ${absolute ? "flex-1 overflow-auto" : ""}`}>{children}</div>
      {selected
        ? corners.map((corner) => (
            <div
              key={corner.name}
              role="button"
              aria-label={corner.label}
              data-box-control=""
              className={`absolute z-40 h-5 w-5 border-2 border-[#181818] bg-white ${corner.className}`}
              style={{ cursor: corner.cursor, touchAction: "none" }}
              onPointerDown={(event) => track(corner.name, event)}
            />
          ))
        : null}
    </div>
  );
}
