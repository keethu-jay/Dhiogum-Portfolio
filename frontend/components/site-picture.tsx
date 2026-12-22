"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { shrinkPicture } from "@/frontend/components/shrink-picture";
import { useSiteImages, type SiteImage } from "@/frontend/components/site-images";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

/** A site picture that can be replaced, cropped, or removed in the editor. */
export function SitePicture({
  imageKey,
  editing = false,
  className = "",
  wrapClass = "",
}: {
  imageKey: string;
  editing?: boolean;
  className?: string;
  wrapClass?: string;
}) {
  const initial = useSiteImages().find((item) => item.key === imageKey) ?? null;
  const [image, setImage] = useState<SiteImage | null>(initial);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [retry, setRetry] = useState<File | null>(null);

  useEffect(() => {
    if (initial?.imageUrl) return;
    let cancel = false;
    fetch("/api/site-images")
      .then((response) => response.json())
      .then((body: { images?: SiteImage[] }) => {
        if (!cancel) setImage(body.images?.find((item) => item.key === imageKey) ?? null);
      })
      .catch(() => {
        if (!cancel) setError("The picture could not be loaded.");
      });
    return () => {
      cancel = true;
    };
  }, [imageKey, initial?.imageUrl]);

  async function upload(file: File) {
    setPending(true);
    setError("");
    try {
      const shrunk = await shrinkPicture(file);
      const body = new FormData();
      body.set("key", imageKey);
      body.set("file", shrunk.file);
      const response = await fetch("/api/site-images", { method: "POST", body });
      const payload = (await response.json().catch(() => null)) as { image?: SiteImage; error?: string } | null;
      if (!response.ok || !payload?.image) {
        setRetry(file);
        setError(payload?.error ?? "The picture could not be stored. It is still here so you can try again.");
        noteSaveFailed();
      } else {
        setImage(payload.image);
        setRetry(null);
      }
    } catch {
      setRetry(file);
      setError("The picture could not be stored. It is still here so you can try again.");
      noteSaveFailed();
    }
    setPending(false);
  }

  async function remove() {
    setPending(true);
    const response = await fetch("/api/site-images", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: imageKey, remove: true }),
    });
    const payload = (await response.json().catch(() => null)) as { image?: SiteImage; error?: string } | null;
    setPending(false);
    if (!response.ok || !payload?.image) {
      setError(payload?.error ?? "That picture could not be removed.");
      noteSaveFailed();
      return;
    }
    setImage(payload.image);
  }

  async function crop() {
    const zoom = Number(window.prompt("Zoom, from 1 to 3", String(image?.crop?.zoom ?? 1)));
    if (!Number.isFinite(zoom)) return;
    const response = await fetch("/api/site-images", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: imageKey, crop: { x: 0.5, y: 0.5, zoom: Math.min(3, Math.max(1, zoom)) } }),
    });
    const payload = (await response.json().catch(() => null)) as { image?: SiteImage; error?: string } | null;
    if (!response.ok || !payload?.image) {
      setError(payload?.error ?? "That crop could not be saved.");
      noteSaveFailed();
      return;
    }
    setImage(payload.image);
  }

  const shown = image?.imageUrl ? image : null;
  const cropStyle = shown?.crop
    ? { objectFit: "cover" as const, objectPosition: `${shown.crop.x * 100}% ${shown.crop.y * 100}%`, transform: `scale(${shown.crop.zoom})` }
    : undefined;

  if (!shown && !editing) {
    return <div className={`${wrapClass} ${className}`} aria-hidden="true" />;
  }

  return (
    <div className={`flex flex-col gap-2 ${wrapClass}`}>
      {shown ? (
        <Image
          src={shown.imageUrl}
          alt={shown.alt || (imageKey === "about-portrait" ? "Dhiogo Machado" : "")}
          width={imageKey === "about-portrait" ? 900 : 176}
          height={imageKey === "about-portrait" ? 1200 : 44}
          sizes={imageKey === "about-portrait" ? "(max-width: 1024px) 100vw, 40vw" : "180px"}
          loading={imageKey === "about-portrait" || imageKey === "header-vases" ? "eager" : "lazy"}
          fetchPriority={imageKey === "about-portrait" || imageKey === "header-vases" ? "high" : "auto"}
          className={className}
          style={cropStyle}
        />
      ) : null}
      {editing ? (
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer border-[3px] border-muted px-3 py-1 text-sm font-bold">
            {shown ? "Replace" : "Add picture"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
                event.target.value = "";
              }}
            />
          </label>
          {shown ? (
            <>
              <button type="button" className="border-[3px] border-muted px-3 py-1 text-sm font-bold" onClick={() => void crop()} disabled={pending}>
                Crop
              </button>
              <button type="button" className="border-[3px] border-muted px-3 py-1 text-sm font-bold" onClick={() => void remove()} disabled={pending}>
                Delete
              </button>
            </>
          ) : null}
          {retry ? (
            <button type="button" className="border-[3px] border-muted px-3 py-1 text-sm font-bold" onClick={() => void upload(retry)} disabled={pending}>
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm">{error}</p> : null}
    </div>
  );
}
