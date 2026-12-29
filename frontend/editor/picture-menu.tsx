"use client";

/** Parts shared by the side menus for the picture that was clicked. */
import { useRef, type CSSProperties, type ReactNode } from "react";
import type { PictureCrop } from "@/backend/artwork";
import { useSiteCopy } from "@/frontend/components/site-copy";

export function PictureMenuHeader({ onClose }: { onClose: () => void }) {
  const { copy } = useSiteCopy();
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="font-bold">This picture</p>
      <button type="button" className="rounded-full px-2 py-1 text-sm" onClick={onClose} aria-label={copy.closeLabel}>
        ✕
      </button>
    </div>
  );
}

export function MenuHint({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm" style={{ color: "#5c534c" }}>
      {children}
    </p>
  );
}

/** Drag the picture to move it inside its box, and use the slider to zoom. */
export function CropPicker({
  src,
  crop,
  style,
  onChange,
}: {
  src: string;
  crop: PictureCrop;
  style: CSSProperties;
  onChange: (next: PictureCrop) => void;
}) {
  const drag = useRef<{ x: number; y: number; cropX: number; cropY: number } | null>(null);

  return (
    <>
      <div
        className="relative w-full cursor-grab overflow-hidden bg-background active:cursor-grabbing"
        style={style}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, cropX: crop.x, cropY: crop.y };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          const box = event.currentTarget.getBoundingClientRect();
          onChange({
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
          src={src}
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
        <input type="range" min={1} max={3} step={0.05} value={crop.zoom} onChange={(event) => onChange({ ...crop, zoom: Number(event.target.value) })} />
      </label>
    </>
  );
}
