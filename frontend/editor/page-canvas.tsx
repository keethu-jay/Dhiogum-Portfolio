"use client";

/** Draws the editor board: the public page at desktop width, then scaled down, plus editing controls. */
import type { Data } from "@puckeditor/core";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import type { CatalogWork } from "@/backend/artwork";
import type { Components, TextBlockProps } from "@/backend/content-types";
import type { MenuItem } from "@/backend/menu";
import { isThesisStatementBlock } from "@/backend/pages";
import { Hyperlink } from "@/frontend/blocks/hyperlink";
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

/** Desktop public pages are checked at this width. The board uses that width, then scales down. */
const boardWidth = 1440;
const maxZoom = 0.75;

type Anchor = { top: number; left: number };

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
 * The public page at 1440px, then scaled to fit the editor, so editing starts from what visitors see.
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
  const scroller = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(900);
  const [zoom, setZoom] = useState(maxZoom);
  const [activeId, setActiveId] = useState<string | null>(null);
  const rootProps = data.root?.props as { title?: unknown; kicker?: unknown; look?: unknown; thumbRatio?: unknown; captions?: unknown } | undefined;
  const look = pageLookProps(readLook(rootProps?.look));
  const { copy } = useSiteCopy();
  const slideTitle = typeof rootProps?.title === "string" && rootProps.title.length > 0 ? rootProps.title : copy.thesisTitle;
  const slideKicker = typeof rootProps?.kicker === "string" && rootProps.kicker.length > 0 ? rootProps.kicker : copy.thesisKicker;
  const blocks = data.content;
  const thesisStatement = path === "/portfolio/thesis" ? blocks.find((item) => isThesisStatementBlock(item)) : undefined;
  const statementProps = thesisStatement?.type === "TextBlock" ? (thesisStatement.props as TextBlockProps) : null;
  const statementId = thesisStatement ? String(thesisStatement.props.id ?? "") : "";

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
    const node = scroller.current;
    if (!node) return;

    const fit = () => {
      // Keep the 1440px page readable, and shrink further only when the canvas is narrower.
      const next = Math.min(maxZoom, Math.max(0.45, (node.clientWidth - 32) / boardWidth));
      setZoom((current) => (Math.abs(current - next) < 0.005 ? current : next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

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
    <div ref={scroller} className="min-h-0 flex-1 overflow-auto" style={{ background: "#e4dfd8" }}>
      <div id="text-tools" className="sticky top-0 z-40 empty:hidden" />
      <p className="px-6 pt-4 text-center text-sm" style={{ color: "#5c534c" }}>
        {path === "/" ? (
          `${Math.round(zoom * 100)}% · Double-click the words. Hover a picture for crop, add, and delete.`
        ) : (
          <>
            <span className="mb-1 block text-base leading-none tracking-[0.5em]" aria-hidden="true">
              ↑ ↑ ↑
            </span>
            Double-click any words to edit them. Drag a text box from its bar, pull a corner to resize, and Delete removes it.
          </>
        )}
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
            {path === "/portfolio" ? <PortfolioAlbum works={works} editing albumWidth={980} /> : null}
            {path === "/portfolio/thesis" ? (
              <ThesisSlideshow
                editing
                works={works}
                kicker={slideKicker}
                title={slideTitle}
                thumbRatio={typeof rootProps?.thumbRatio === "string" ? rootProps.thumbRatio : "4:3"}
                captions={typeof rootProps?.captions === "string" ? rootProps.captions : "under"}
                statement={
                  statementProps ? (
                    <TextBlock
                      heading={statementProps.heading}
                      body={statementProps.body}
                      level={statementProps.level}
                      headingSize={statementProps.headingSize}
                      headingFont={statementProps.headingFont}
                      headingColor={statementProps.headingColor}
                      x={statementProps.x}
                      y={statementProps.y}
                      width={statementProps.width}
                      height={statementProps.height}
                      layout="thesis"
                      editing={{
                        onHeading: (heading) => onText(statementId, { heading }),
                        onBody: (body) => onText(statementId, { body }),
                        onStyle: (style) => onText(statementId, style),
                      }}
                    />
                  ) : null
                }
                onLabel={onSlide}
              />
            ) : null}
            {showBlocks(path, blocks.length)
              ? blocks.map((item) => {
                  if (isThesisStatementBlock(item) && path === "/portfolio/thesis") return null;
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
