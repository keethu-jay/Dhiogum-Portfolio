"use client";

import type { Data } from "@puckeditor/core";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { artworkNeedsDetails, type CatalogWork } from "@/backend/artwork";
import type { Components, TextBlockProps } from "@/backend/content-types";
import type { MenuItem } from "@/backend/menu";
import { Announcement } from "@/frontend/blocks/announcement";
import { Hero } from "@/frontend/blocks/hero";
import { Hyperlink } from "@/frontend/blocks/hyperlink";
import { PortfolioList } from "@/frontend/blocks/portfolio-list";
import { TextBlock } from "@/frontend/blocks/text-block";
import { TextBox } from "@/frontend/blocks/text-box";
import { InquiryForm } from "@/frontend/components/inquiry-form";
import { HomeCarousel } from "@/frontend/components/home-carousel";
import { pageLookProps, readLook } from "@/frontend/components/page-look";
import { PortfolioAlbum } from "@/frontend/components/portfolio-album";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { SiteShell } from "@/frontend/components/site-shell";
import { ThesisSlideshow } from "@/frontend/components/thesis-slideshow";
import { editorConfig } from "@/frontend/editor/config";

/** The page is drawn at this share of its desktop size, close to a Canva zoom. */
const zoom = 0.75;
const boardWidth = 1280;

type Anchor = { top: number; left: number };

function blocksFor(path: string, data: Data) {
  if (path === "/portfolio/thesis") {
    return data.content.filter((block) => block.type !== "PortfolioList");
  }

  return data.content;
}

function showBlocks(path: string, count: number) {
  if (path === "/" || path === "/portfolio") {
    return count > 0;
  }

  return true;
}

function BlockView({ item }: { item: Data["content"][number] }) {
  const component = editorConfig.components[item.type as keyof typeof editorConfig.components];
  if (!component) {
    return null;
  }

  const render = component.render as (props: Record<string, unknown>) => ReactNode;
  return <>{render(item.props)}</>;
}

/**
 * The public page, shrunk to 75%, so editing starts from what visitors see.
 * Clicking a section reports that section. The site name reports the page look.
 */
export function PageCanvas({
  path,
  data,
  menu,
  selectedId,
  onSelect,
  onText,
  onRename,
  onRemove,
  onSlide,
  works = [],
}: {
  path: string;
  data: Data;
  menu: MenuItem[];
  selectedId: string | null;
  onSelect: (id: string, anchor: Anchor) => void;
  onText: (id: string, patch: Partial<TextBlockProps> & Record<string, unknown>) => void;
  onRename: (path: string, label: string) => void;
  onRemove: (id: string) => void;
  onSlide?: (patch: { kicker?: string; title?: string }) => void;
  works?: CatalogWork[];
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(900);
  const [activeId, setActiveId] = useState<string | null>(null);
  const rootProps = data.root?.props as { title?: unknown; kicker?: unknown; look?: unknown; thumbRatio?: unknown; captions?: unknown } | undefined;
  const look = pageLookProps(readLook(rootProps?.look));
  const { copy } = useSiteCopy();
  const slideTitle = typeof rootProps?.title === "string" && rootProps.title.length > 0 ? rootProps.title : copy.thesisTitle;
  const slideKicker = typeof rootProps?.kicker === "string" && rootProps.kicker.length > 0 ? rootProps.kicker : copy.thesisKicker;
  const blocks = blocksFor(path, data);

  useEffect(() => {
    const node = frame.current;
    if (!node) {
      return;
    }

    const measure = () => {
      const main = node.querySelector("main");
      if (main) {
        let flow = 0;
        let boxes = 0;
        for (const child of main.children) {
          if (!(child instanceof HTMLElement)) continue;
          const bottom = child.offsetTop + child.offsetHeight;
          if (child.hasAttribute("data-text-box")) boxes = Math.max(boxes, bottom);
          else if (!child.hasAttribute("data-page-spacer")) flow = Math.max(flow, bottom);
        }
        const extra = Math.max(0, Math.ceil(boxes + 32 - flow));
        const spacer = main.querySelector("[data-page-spacer]");
        if (spacer instanceof HTMLElement && spacer.offsetHeight !== extra) {
          spacer.style.height = `${extra}px`;
        }
      }
      const next = node.offsetHeight;
      setHeight((current) => (current === next ? current : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.querySelectorAll("[data-text-box]").forEach((box) => observer.observe(box));
    return () => observer.disconnect();
  }, [path, data]);

  useEffect(() => {
    function down(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-move-box], #text-tools, [data-edit-popup]")) return;
      setActiveId(null);
    }

    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, []);

  return (
    <div className="min-h-0 flex-1 overflow-auto" style={{ background: "#e4dfd8" }}>
      <div id="text-tools" className="sticky top-0 z-40 empty:hidden" />
      <p className="px-6 pt-4 text-center text-sm" style={{ color: "#5c534c" }}>
        {path === "/" ? (
          "75% · Double-click the words. Hover a picture for crop, add, and delete."
        ) : (
          <>
            <span className="mb-1 block text-base leading-none tracking-[0.5em]" aria-hidden="true">
              ↑ ↑ ↑
            </span>
            Double-click any words to edit them. Drag a text box from its bar, pull a corner to resize, and Delete removes it.
          </>
        )}
        {works.some((work) => artworkNeedsDetails(work)) ? (
          <span className="mt-2 block font-bold">{copy.needsTitle}: {works.filter((work) => artworkNeedsDetails(work)).length}</span>
        ) : null}
      </p>
      <div className="overflow-hidden" style={{ width: boardWidth * zoom, height: height * zoom, margin: "16px auto 32px" }}>
        <div
          ref={frame}
          className={look.className}
          style={{
            width: boardWidth,
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            background: "var(--background)",
            color: "var(--foreground)",
            ...look.style,
          }}
        >
          <SiteShell path={path} menu={menu} board onRename={onRename}>
            {path === "/" ? <HomeCarousel works={works} /> : null}
            {path === "/portfolio" ? <PortfolioAlbum works={works} editing /> : null}
            {path === "/portfolio/thesis" ? (
              <ThesisSlideshow
                editing
                works={works}
                kicker={slideKicker}
                title={slideTitle}
                thumbRatio={typeof rootProps?.thumbRatio === "string" ? rootProps.thumbRatio : "4:3"}
                captions={typeof rootProps?.captions === "string" ? rootProps.captions : "under"}
                onLabel={onSlide}
              />
            ) : null}
            {showBlocks(path, blocks.length)
              ? blocks.map((item) => {
                  const id = String(item.props.id ?? "");
                  const component = editorConfig.components[item.type as keyof typeof editorConfig.components];
                  const name = component?.label ?? "Section";
                  const selected = id.length > 0 && id === selectedId;

                  const patch = (next: Record<string, unknown>) => onText(id, next);

                  if (item.type === "TextBlock") {
                    const props = item.props as TextBlockProps;
                    return (
                      <TextBlock
                        key={id || item.type}
                        heading={props.heading}
                        body={props.body}
                        level={props.level}
                        headingSize={props.headingSize}
                        headingFont={props.headingFont}
                        headingColor={props.headingColor}
                        x={props.x}
                        y={props.y}
                        width={props.width}
                        height={props.height}
                        layout={
                          id.startsWith("section-")
                            ? undefined
                            : props.layout === "about" || props.layout === "thesis"
                              ? props.layout
                              : id === "about-body" || props.heading === "Artist Statement"
                                ? "about"
                                : id === "thesis-statement" || props.heading.startsWith("Undergraduate Thesis")
                                  ? "thesis"
                                  : undefined
                        }
                        editing={{
                          onHeading: (heading) => onText(id, { heading }),
                          onBody: (body) => onText(id, { body }),
                          onStyle: (style) => onText(id, style),
                          onFrame: (next) => onText(id, next),
                          onRemove: () => onRemove(id),
                          selected: activeId === id,
                          onSelect: () => setActiveId(id),
                        }}
                      />
                    );
                  }

                  if (item.type === "TextBox") {
                    const props = item.props as Components["TextBox"];
                    return (
                      <TextBox
                        key={id || item.type}
                        text={props.text}
                        x={props.x}
                        y={props.y}
                        width={props.width}
                        height={props.height}
                        background={props.background}
                        editing
                        selected={activeId === id}
                        onSelect={() => setActiveId(id)}
                        onChange={patch}
                        onRemove={() => onRemove(id)}
                      />
                    );
                  }

                  if (item.type === "InquirySection") {
                    const props = item.props as Components["InquirySection"];
                    return <InquiryForm key={id || item.type} heading={props.heading} body={props.body} editing={patch} />;
                  }

                  if (item.type === "Hyperlink") {
                    const props = item.props as Components["Hyperlink"];
                    return <Hyperlink key={id || item.type} label={props.label} href={props.href} note={props.note} editing={patch} />;
                  }

                  if (item.type === "Hero") {
                    const props = item.props as Components["Hero"];
                    return (
                      <Hero
                        key={id || item.type}
                        eyebrow={props.eyebrow}
                        title={props.title}
                        summary={props.summary}
                        buttonLabel={props.buttonLabel}
                        buttonHref={props.buttonHref}
                        editing={patch}
                      />
                    );
                  }

                  if (item.type === "Announcement") {
                    const props = item.props as Components["Announcement"];
                    return (
                      <Announcement
                        key={id || item.type}
                        title={props.title}
                        date={props.date}
                        body={props.body}
                        image={props.image}
                        layout={props.layout}
                        editing={patch}
                      />
                    );
                  }

                  if (item.type === "PortfolioList") {
                    const props = item.props as Components["PortfolioList"];
                    return (
                      <PortfolioList
                        key={id || item.type}
                        heading={props.heading}
                        intro={props.intro}
                        columns={props.columns}
                        linkLabel={props.linkLabel}
                        linkHref={props.linkHref}
                        works={props.works}
                        editing={patch}
                      />
                    );
                  }

                  return (
                    <div key={id || item.type} className="relative">
                      <div inert className={selected ? "outline outline-[3px] outline-line" : undefined}>
                        <BlockView item={item} />
                      </div>
                      <button
                        type="button"
                        aria-label={`Edit ${name}`}
                        className="absolute inset-0 z-10 cursor-pointer"
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          const box = event.currentTarget.getBoundingClientRect();
                          onSelect(id, { top: box.top, left: box.right + 12 });
                        }}
                      />
                    </div>
                  );
                })
              : null}
            <div data-page-spacer="" className="shrink-0" />
          </SiteShell>
        </div>
      </div>
    </div>
  );
}
