import Image from "next/image";
import type { CatalogWork } from "@/backend/artwork";
import { artworkAlt, thesisBorderOf, thesisFrameOf } from "@/backend/artwork";
import { cssPaint } from "@/frontend/components/palette";

/** Whole picture at its saved size, with border and padding. Used on the lightbox and the picture page. */
export function FramedPicture({
  work,
  maxHeight = "calc(100dvh - 8rem)",
  alt,
}: {
  work: CatalogWork;
  maxHeight?: string;
  alt?: string;
}) {
  const frame = thesisFrameOf(work);
  const border = thesisBorderOf(work);
  const inset = border.padding * 2 + border.width * 2;

  return (
    <div
      className="flex w-full max-w-full items-center justify-center"
      style={{
        border: `${border.width}px solid ${cssPaint(border.color, "var(--panel)")}`,
        padding: border.padding,
        boxSizing: "border-box",
        maxWidth: frame.width + inset,
        maxHeight,
      }}
    >
      <Image
        src={work.src}
        alt={alt ?? artworkAlt(work)}
        width={frame.width}
        height={frame.height}
        sizes="(max-width: 768px) 100vw, 70vw"
        loading="eager"
        fetchPriority="high"
        className="h-auto w-full max-w-full object-contain"
        style={{
          maxWidth: frame.width,
          maxHeight: `calc(${maxHeight} - ${inset}px)`,
        }}
      />
    </div>
  );
}
