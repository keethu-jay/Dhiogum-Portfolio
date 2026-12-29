import Image from "next/image";
import type { CatalogWork } from "@/backend/artwork";
import { artworkAlt, thesisBorderOf, thesisFrameOf } from "@/backend/artwork";
import { cssPaint } from "@/frontend/components/palette";

/** Whole picture at its saved size, with border and padding. Used on the thesis carousel and the picture page. */
export function FramedPicture({
  work,
  maxHeight = "calc(100dvh - 8rem)",
  maxWidth,
  alt,
  fit = false,
  capTwice = false,
}: {
  work: CatalogWork;
  maxHeight?: string;
  maxWidth?: string;
  alt?: string;
  /** Fit inside the parent instead of stretching to the saved width. */
  fit?: boolean;
  /** Never draw larger than twice the file's own size. */
  capTwice?: boolean;
}) {
  const frame = thesisFrameOf(work);
  const border = thesisBorderOf(work);
  const inset = border.padding * 2 + border.width * 2;
  const capWidth = capTwice ? work.width * 2 : frame.width;
  const capHeight = capTwice ? work.height * 2 : frame.height;
  const drawWidth = Math.min(frame.width, capWidth);
  const drawHeight = Math.min(frame.height, capHeight);

  return (
    <div
      className={`flex max-w-full items-center justify-center ${fit ? "h-full w-full min-h-0 min-w-0" : "w-full"}`}
      style={{
        border: `${border.width}px solid ${cssPaint(border.color, "var(--panel)")}`,
        padding: border.padding,
        boxSizing: "border-box",
        maxWidth: fit ? "100%" : (maxWidth ?? drawWidth + inset),
        maxHeight: fit ? "100%" : maxHeight,
        width: fit ? "100%" : undefined,
        height: fit ? "100%" : undefined,
        // Grid and flex items default to min-height:auto, so a tall file would grow this box
        // and the picture's 100% max-height would follow that overflow instead of the frame.
        minWidth: fit ? 0 : undefined,
        minHeight: fit ? 0 : undefined,
      }}
    >
      <Image
        src={work.src}
        alt={alt ?? artworkAlt(work)}
        width={drawWidth}
        height={drawHeight}
        sizes={fit ? "(max-width: 900px) 320px, 480px" : "(max-width: 768px) 100vw, 70vw"}
        loading="eager"
        fetchPriority="high"
        // The carousel sizes from the file's own pixels. An optimized smaller bitmap would shrink the picture with width:auto.
        unoptimized={fit}
        className={`object-contain ${fit ? "thesis-fit-picture" : "h-auto w-full max-w-full"}`}
        style={{
          maxWidth: fit ? `min(${drawWidth}px, calc(100% - 88px))` : drawWidth,
          maxHeight: fit ? `min(${drawHeight}px, calc(100% - 120px))` : inset ? `calc(${maxHeight} - ${inset}px)` : maxHeight,
          width: fit ? "auto" : undefined,
          height: fit ? "auto" : undefined,
          borderRadius: fit ? 10 : undefined,
          boxShadow: fit ? "0 16px 48px color-mix(in srgb, var(--black) 45%, transparent)" : undefined,
        }}
      />
    </div>
  );
}
