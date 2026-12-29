"use client";

/** A page section of paragraphs, with an optional picture or contact card. */
import { useState } from "react";
import type { CSSProperties } from "react";
import type { TextBlockProps } from "@/backend/content-types";
import { paragraphList, plainToInline } from "@/frontend/blocks/rich-text";
import { ContactCard } from "@/frontend/components/contact-card";
import { SitePicture } from "@/frontend/components/site-picture";
import { EditableWords, InlineRoot } from "@/frontend/components/inline-text";
import { PageSection } from "@/frontend/components/page-section";
import { cssPaint, isPaint } from "@/frontend/components/palette";
import { fontStacks } from "@/frontend/components/font-stacks";
import { BoxFrame, type BoxGeom } from "@/frontend/editor/box-frame";

/** The size already on the page, until someone types a number. */
export function headingSizeOf(level: string | undefined, headingSize: unknown) {
  if (typeof headingSize === "number" && headingSize >= 12 && headingSize <= 200) {
    return Math.round(headingSize);
  }

  return level === "section" ? 40 : 68;
}

export function headingFontOf(headingFont: unknown) {
  return typeof headingFont === "string" && headingFont in fontStacks ? headingFont : "Clash Display";
}

const copyClass = "mt-4 max-w-3xl text-lg leading-8 sm:text-xl sm:leading-9 [&_a]:underline";

function RichParagraph({ text, className = "", thesis = false }: { text: string; className?: string; thesis?: boolean }) {
  return <p className={`${thesis ? "" : copyClass} ${className}`} dangerouslySetInnerHTML={{ __html: plainToInline(text) }} />;
}

type Editing = {
  onHeading: (heading: string) => void;
  onBody: (body: string) => void;
  onStyle: (patch: { headingSize?: number; headingFont?: string; headingColor?: string }) => void;
  onFrame?: (next: BoxGeom) => void;
  onRemove?: () => void;
  selected?: boolean;
  onSelect?: () => void;
};

/** A heading and paragraphs. In the editor, double-click the words to type in place. */
export function TextBlock({
  heading,
  body,
  level,
  headingSize,
  headingFont,
  headingColor,
  layout,
  x,
  y,
  width,
  height,
  editing,
}: TextBlockProps & { editing?: Editing }) {
  const about = layout === "about" || heading === "Artist Statement";
  const thesis = layout === "thesis" || heading.startsWith("Undergraduate Thesis");
  const size = headingSizeOf(level, headingSize);
  const font = headingFontOf(headingFont);
  const headingStyle: CSSProperties = {
    fontSize: size,
    fontFamily: fontStacks[font],
    color: headingColor && isPaint(headingColor) ? cssPaint(headingColor) : undefined,
  };
  const shown = thesis ? body.replace(/^Thesis Statement:\s*/i, "").trim() : body;
  const [focus, setFocus] = useState<number | null>(null);
  const paragraphs = paragraphList(shown, Boolean(editing));
  const [first, ...rest] = paragraphs;
  const headingClass = "font-bold leading-tight tracking-tight text-line";

  function write(index: number, value: string) {
    const next = paragraphList(shown, true);
    next[index] = value;
    editing?.onBody(next.join("\n\n"));
  }

  function words(text: string, index: number, className: string) {
    if (!editing) {
      return <RichParagraph text={text} className={className} thesis={thesis} />;
    }

    return (
      <EditableWords
        text={text}
        className={`${thesis ? "" : copyClass} ${className}`}
        autoFocusAt={focus === index ? null : undefined}
        onCommit={(value) => write(index, value)}
        onSplit={(before, after) => {
          const next = paragraphList(shown, true);
          next.splice(index, 1, before, after);
          editing.onBody(next.join("\n\n"));
          setFocus(index + 1);
        }}
        onMerge={
          index > 0
            ? () => {
                const next = paragraphList(shown, true);
                const previous = next[index - 1] ?? "";
                next.splice(index - 1, 2, `${previous} ${next[index] ?? ""}`.trim());
                editing.onBody(next.join("\n\n"));
                setFocus(index - 1);
              }
            : undefined
        }
      />
    );
  }

  const headingNode = thesis ? null : editing ? (
    <EditableWords
      heading
      text={heading}
      className={headingClass}
      style={headingStyle}
      onCommit={editing.onHeading}
    />
  ) : level === "page" ? (
    <h1 className={headingClass} style={headingStyle}>
      {heading}
    </h1>
  ) : (
    <h2 className={headingClass} style={headingStyle}>
      {heading}
    </h2>
  );

  const thesisCopy = thesis ? "thesis-statement" : "";
  const bodyCopy = (
    <div className={thesisCopy}>
      {about ? (
        <div className="mt-6 flex w-full flex-col items-stretch gap-6 @lg:flex-row @lg:items-start">
          <SitePicture
            imageKey="about-portrait"
            editing={Boolean(editing)}
            wrapClass="w-full shrink-0 @lg:w-[40%]"
            className="aspect-[3/4] h-auto w-full rounded-2xl object-cover"
          />
          <div className="min-w-0 flex-1">
            {first !== undefined && first.length > 0 ? words(first, 0, "!mt-0") : editing ? words(first ?? "", 0, "!mt-0") : null}
          </div>
          <ContactCard page="about" className="w-full shrink-0 self-start @lg:w-auto" />
        </div>
      ) : null}
      {(about ? rest : paragraphs).map((paragraph, index) => (
        <div key={about ? index + 1 : index}>
          {words(paragraph, about ? index + 1 : index, "")}
        </div>
      ))}
    </div>
  );

  if (thesis) {
    return editing ? (
      <InlineRoot headingSize={size} headingFont={font} headingColor={headingColor} onStyle={editing.onStyle}>
        {bodyCopy}
      </InlineRoot>
    ) : (
      bodyCopy
    );
  }

  const section = (
    <PageSection className={about ? "py-10 sm:py-14" : undefined}>
      {editing ? (
        <InlineRoot headingSize={size} headingFont={font} headingColor={headingColor} onStyle={editing.onStyle}>
          {headingNode}
          {bodyCopy}
        </InlineRoot>
      ) : (
        <>
          {headingNode}
          {bodyCopy}
        </>
      )}
    </PageSection>
  );

  const placed = typeof x === "number" && typeof y === "number" ? { x, y, width: width ?? 720, height: height ?? 320 } : null;

  if (editing?.onFrame && editing.onSelect) {
    return (
      <BoxFrame
        placed={placed}
        onChange={editing.onFrame}
        selected={Boolean(editing.selected)}
        onSelect={editing.onSelect}
        onRemove={editing.onRemove}
      >
        {section}
      </BoxFrame>
    );
  }

  if (!placed) return section;

  return (
    <div
      // Saved x/y are desktop pixels. Below 1024px the boxes stack by position, full width.
      className="absolute z-20 overflow-auto @max-lg:!static @max-lg:!left-auto @max-lg:!top-auto @max-lg:!h-auto @max-lg:!w-full @max-lg:!overflow-visible"
      style={{
        left: placed.x,
        top: placed.y,
        width: placed.width,
        height: placed.height,
        order: Math.round(placed.y) * 100000 + Math.round(placed.x),
      }}
    >
      {section}
    </div>
  );
}
