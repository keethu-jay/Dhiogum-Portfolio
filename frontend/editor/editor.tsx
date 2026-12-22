"use client";

/** The visual editor. The page is drawn at 75% size, with popups for each section. */
import type { Data } from "@puckeditor/core";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CatalogWork } from "@/backend/artwork";
import type { PageLook } from "@/backend/content-types";
import type { SiteCopy } from "@/backend/site-words";
import type { MenuItem } from "@/backend/menu";
import { readLook } from "@/frontend/components/page-look";
import { AlbumArrange, AlbumEditProvider, AlbumSideMenu, ThesisPageSettings } from "@/frontend/editor/album-edit";
import { EditPopup } from "@/frontend/editor/edit-popup";
import { editorConfig } from "@/frontend/editor/config";
import { MenuEditor } from "@/frontend/editor/menu-editor";
import { PageCanvas } from "@/frontend/editor/page-canvas";
import { PageLookField } from "@/frontend/editor/page-look-field";
import { HomeFocal, ReelEditProvider, ReelSideMenu } from "@/frontend/editor/reel-edit";
import { useStayInEditor } from "@/frontend/editor/stay-in-editor";
import { SiteCopyProvider } from "@/frontend/components/site-copy";
import { editHref } from "@/frontend/editor/edit-href";

/** Editing stays on a computer. Phones get a short note instead of the editor. */
const desktopQuery = "(min-width: 1024px)";

const addable = ["TextBox", "TextBlock", "Hyperlink", "InquirySection"] as const;

type Anchor = { top: number; left: number };
type Pop = { blockId: string | null; top: number; left: number };
type SavePhase = "idle" | "saving" | "saved" | "error";
type SaveNote = { phase: SavePhase; label: string };

/** Spinner and a short name for the page or menu being written to Supabase. */
function SaveMark({ note }: { note: SaveNote }) {
  if (note.phase === "idle") {
    return null;
  }

  const saving = note.phase === "saving";
  const text = note.phase === "error" ? note.label : saving ? `Saving ${note.label}` : `Saved ${note.label}`;

  return (
    <span className="inline-flex items-center gap-2 text-sm" role="status" style={{ color: note.phase === "error" ? "#8a2b12" : "#5a5a5a" }}>
      {saving ? (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 animate-spin">
          <circle cx="12" cy="12" r="9" fill="none" stroke="#d7d0c8" strokeWidth="3" />
          <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="#181818" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : note.phase === "saved" ? (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
          <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#181818" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
      <span className="max-w-48 truncate">{text}</span>
    </span>
  );
}

/**
 * Editing shows the same page visitors see, at 75% size.
 * Puck stores the page. Its sidebars and zoom chrome are not on screen.
 * Clicking a section opens a popup. The name opens colors and type.
 */
export function Editor({
  path,
  data,
  menu,
  copy,
  works = [],
}: {
  path: string;
  data: Data;
  menu: MenuItem[];
  copy: SiteCopy;
  works?: CatalogWork[];
}) {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const [save, setSave] = useState<SaveNote>({ phase: "idle", label: "" });
  const [pages, setPages] = useState(menu);
  const [draft, setDraft] = useState(data);
  const [pop, setPop] = useState<Pop | null>(null);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const timer = useRef<number | null>(null);
  const history = useRef<Data[]>([]);
  const undoing = useRef(false);
  const menuTimer = useRef<number | null>(null);
  const pagesRef = useRef(menu);
  const draftRef = useRef(data);
  const pendingSave = useRef<Data | null>(null);
  const saveSeq = useRef(0);
  const pathRef = useRef(path);
  useStayInEditor();

  useEffect(() => {
    draftRef.current = draft;
    pathRef.current = path;
    pagesRef.current = pages;
  }, [draft, path, pages]);

  useEffect(() => {
    const fail = () => setSave({ phase: "error", label: copy.notSavedYet });
    window.addEventListener("editor-save-failed", fail);
    return () => window.removeEventListener("editor-save-failed", fail);
  }, [copy.notSavedYet]);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
      }

      const next = pendingSave.current;
      if (!next) {
        return;
      }

      pendingSave.current = null;
      void fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: next, path: pathRef.current }),
        keepalive: true,
      });
    };
  }, []);

  function pageLabel() {
    return pages.find((page) => page.path === path)?.label ?? "this page";
  }

  async function persist(next: Data) {
    const seq = ++saveSeq.current;
    const label = pageLabel();
    setSave({ phase: "saving", label });
    const response = await fetch("/api/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: next, path }),
    });

    if (seq !== saveSeq.current) {
      return;
    }

    if (!response.ok) {
      setSave({ phase: "error", label: copy.notSavedYet });
      return;
    }

    setSave({ phase: "saved", label });
  }

  function schedule(next: Data) {
    if (!undoing.current && JSON.stringify(draftRef.current) !== JSON.stringify(next)) {
      history.current = [...history.current, draftRef.current].slice(-40);
      setCanUndo(true);
    }
    draftRef.current = next;
    pendingSave.current = next;
    setDraft(next);
    setSave({ phase: "saving", label: pageLabel() });
    if (timer.current) {
      window.clearTimeout(timer.current);
    }

    timer.current = window.setTimeout(() => {
      pendingSave.current = null;
      void persist(next);
    }, 400);
  }

  function undo() {
    const previous = history.current.pop();
    setCanUndo(history.current.length > 0);
    if (!previous) return;
    undoing.current = true;
    schedule(previous);
    undoing.current = false;
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPop(null);
        setPagesOpen(false);
        setSettingsOpen(false);
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
        const target = event.target;
        if (target instanceof HTMLElement && target.isContentEditable) return;
        event.preventDefault();
        undo();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function changeText(id: string, patch: Record<string, unknown>) {
    schedule({
      ...draftRef.current,
      content: draftRef.current.content.map((item) => {
        if (String(item.props.id) !== id) return item;
        const props = { ...item.props, ...patch };
        if (String(item.props.id).startsWith("section-")) {
          delete (props as { layout?: string }).layout;
        }
        return { ...item, props };
      }),
    });
  }

  function rename(pagePath: string, label: string) {
    const next = pagesRef.current.map((item) => (item.path === pagePath ? { ...item, label } : item));
    pagesRef.current = next;
    setPages(next);
    if (menuTimer.current) window.clearTimeout(menuTimer.current);
    menuTimer.current = window.setTimeout(() => {
      void fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: pagesRef.current }),
      }).then((response) => {
        if (!response.ok) setSave({ phase: "error", label: copy.notSavedYet });
      }).catch(() => setSave({ phase: "error", label: copy.notSavedYet }));
    }, 400);
  }

  function setSlide(patch: { kicker?: string; title?: string; thumbRatio?: string; captions?: string }) {
    const current = draftRef.current;
    const props = { ...(current.root?.props ?? {}), title: current.root?.props?.title ?? copy.thesisTitle, ...patch };
    schedule({
      ...current,
      root: { ...current.root, props },
    });
  }

  function setLook(look: PageLook) {
    const props = { ...(draftRef.current.root?.props ?? {}), title: draftRef.current.root?.props?.title ?? "", look };
    schedule({
      ...draftRef.current,
      root: { ...draftRef.current.root, props: props as typeof draftRef.current.root.props },
    });
  }

  function openPop(blockId: string | null, anchor: Anchor) {
    setPagesOpen(false);
    setSettingsOpen(false);
    setPop({ blockId, ...anchor });
  }

  function addSection(type: (typeof addable)[number], anchor: Anchor) {
    const component = editorConfig.components[type];
    const id = `section-${crypto.randomUUID()}`;
    const props = { ...(component.defaultProps ?? {}), id } as Record<string, unknown>;
    if (type === "TextBox") {
      const count = draftRef.current.content.filter((item) => item.type === "TextBox").length;
      props.x = 520 + count * 28;
      props.y = 360 + count * 28;
    }
    const next: Data = {
      ...draftRef.current,
      content: [...draftRef.current.content, { type, props }],
    };
    schedule(next);
    if (type !== "TextBlock" && type !== "TextBox") {
      openPop(id, anchor);
    }
  }

  function removeSection(id: string) {
    schedule({
      ...draftRef.current,
      content: draftRef.current.content.filter((item) => String(item.props.id) !== id),
    });
    setPop(null);
  }

  if (desktop === null) {
    return <main className="min-h-svh bg-background" />;
  }

  if (!desktop) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-6 text-center text-foreground">
        <p className="font-display text-3xl font-bold">{copy.desktopOnly}</p>
        <Link href={path} className="border-[3px] border-foreground px-4 py-2 font-display text-lg font-bold">
          {copy.backLabel}
        </Link>
      </main>
    );
  }

  const canvas = (
    <PageCanvas
      path={path}
      data={draft}
      menu={pages}
      selectedId={pop?.blockId ?? null}
      onSelect={(id, anchor) => openPop(id, anchor)}
      onText={changeText}
      onRename={rename}
      onRemove={removeSection}
      onSlide={setSlide}
      works={works}
    />
  );
  const colors = (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold" style={{ color: "var(--line)" }}>
        Colors
      </h2>
      <PageLookField value={readLook((draft.root?.props as { look?: unknown } | undefined)?.look)} onChange={setLook} />
    </section>
  );
  const addElements = (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold" style={{ color: "var(--line)" }}>
        Add Element
      </h2>
      {addable.map((type) => (
        <button
          key={type}
          type="button"
          className="rounded-full px-4 py-2.5 text-base font-bold text-ink"
          style={{ background: "var(--line)" }}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            addSection(type, { top: box.top, left: Math.max(16, box.left - 280) });
          }}
        >
          {editorConfig.components[type].label}
        </button>
      ))}
    </section>
  );
  const side = (extra?: ReactNode) => (
    <aside className="flex w-80 shrink-0 flex-col gap-8 overflow-y-auto border-l border-[#ece7e2] bg-white p-5" style={{ color: "#181818" }}>
      {extra}
      {colors}
      {addElements}
    </aside>
  );
  const settingsLinks = [
    { href: "/settings?tab=visitors", label: "Viewers" },
    { href: "/settings?tab=inquiries", label: "Inquiries" },
    { href: "/settings?tab=password", label: "Password" },
  ];

  return (
    <SiteCopyProvider initial={copy} editable>
    <div className="flex h-dvh flex-col overflow-hidden" style={{ color: "#181818", background: "#e4dfd8" }}>
      <nav className="flex shrink-0 items-center gap-3 border-b border-[#ece7e2] bg-white px-5 py-3">
        <p className="font-display shrink-0 text-3xl" style={{ color: "#181818" }}>
          Pages
        </p>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {pages.map((page) => {
            const current = page.path === path;

            return (
              <Link
                key={page.path}
                href={editHref(page.path)}
                aria-current={current ? "page" : undefined}
                className="shrink-0 rounded-full px-4 py-2 text-sm font-bold"
                style={{
                  background: current ? "#181818" : "#f3f1ef",
                  color: current ? "#ffffff" : page.visible ? "#181818" : "#8a8a8a",
                }}
              >
                {page.label}
              </Link>
            );
          })}
          <span className="relative shrink-0" data-editor-menu>
            <button
              type="button"
              aria-label="Add a page"
              aria-expanded={pagesOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#181818] text-xl leading-none text-white"
              onClick={() => {
                setSettingsOpen(false);
                setPop(null);
                setPagesOpen((open) => !open);
              }}
            >
              +
            </button>
            {pagesOpen ? (
              <div
                data-edit-popup
                className="absolute left-0 z-50 mt-2 rounded-3xl bg-white shadow-2xl"
                onMouseDown={(event) => event.stopPropagation()}
              >
                <MenuEditor
                  menu={pages}
                  onMenu={(next) => {
                    pagesRef.current = next;
                    setPages(next);
                  }}
                  onSave={(phase, label) => setSave({ phase, label })}
                />
              </div>
            ) : null}
          </span>
        </div>
        <button
          type="button"
          aria-label="Undo"
          title="Undo"
          disabled={!canUndo}
          onClick={() => undo()}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-sm font-bold disabled:opacity-40"
          style={{ background: "#f3f1ef", color: "#181818" }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
            <path d="M9 7H5v4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 11a7 7 0 1 0 2-5L5 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Undo
        </button>
        <SaveMark note={save} />
        {save.phase === "error" ? (
          <button
            type="button"
            className="rounded-full px-3 py-2 text-sm font-bold"
            style={{ background: "#f3f1ef", color: "#181818" }}
            onClick={() => void persist(draftRef.current)}
          >
            {copy.retryLabel}
          </button>
        ) : null}
        <span className="group relative shrink-0" data-editor-menu>
          <button
            type="button"
            aria-label="Settings"
            title="Settings"
            aria-expanded={settingsOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#181818] text-white"
            onClick={() => {
              setPagesOpen(false);
              setPop(null);
              setSettingsOpen((open) => !open);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
              <path
                fill="currentColor"
                d="M19.4 13.5a7.7 7.7 0 0 0 .1-1.5 7.7 7.7 0 0 0-.1-1.5l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-2.6-1.5l-.4-2.5h-4l-.4 2.5a7.4 7.4 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6a7.7 7.7 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"
              />
            </svg>
          </button>
          {settingsOpen ? null : (
            <span className="pointer-events-none absolute right-0 top-full z-50 mt-2 hidden rounded-full bg-[#181818] px-3 py-1 text-sm font-bold text-white group-hover:block">
              Settings
            </span>
          )}
          {settingsOpen ? (
            <div
              data-edit-popup
              className="absolute right-0 z-50 mt-2 flex w-44 flex-col rounded-3xl bg-white p-2 shadow-2xl"
              onMouseDown={(event) => event.stopPropagation()}
            >
              {settingsLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-2xl px-3 py-2 text-sm font-bold hover:bg-[#f3f1ef]"
                  style={{ color: "#181818" }}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ) : null}
        </span>
      </nav>
      {path === "/" ? (
        <ReelEditProvider initial={works}>
          <div className="flex min-h-0 flex-1">
            {canvas}
            {side(
              <>
                <HomeFocal />
                <ReelSideMenu />
              </>,
            )}
          </div>
        </ReelEditProvider>
      ) : path === "/portfolio" || path === "/portfolio/thesis" ? (
        <AlbumEditProvider initial={works}>
          <div className="flex min-h-0 flex-1">
            {canvas}
            {side(
              <>
                {path === "/portfolio" ? <AlbumArrange /> : null}
                {path === "/portfolio/thesis" ? (
                  <ThesisPageSettings
                    ratio={
                      typeof (draft.root?.props as { thumbRatio?: unknown } | undefined)?.thumbRatio === "string"
                        ? String((draft.root?.props as { thumbRatio?: string }).thumbRatio)
                        : "4:3"
                    }
                    captions={
                      typeof (draft.root?.props as { captions?: unknown } | undefined)?.captions === "string"
                        ? String((draft.root?.props as { captions?: string }).captions)
                        : "under"
                    }
                    onChange={setSlide}
                  />
                ) : null}
                <AlbumSideMenu shared={path === "/portfolio/thesis"} />
              </>,
            )}
          </div>
        </AlbumEditProvider>
      ) : (
        <div className="flex min-h-0 flex-1">
          {canvas}
          {side()}
        </div>
      )}
      {pop ? (
        <EditPopup
          data={draft}
          anchor={pop}
          blockId={pop.blockId}
          onChange={schedule}
          onClose={() => setPop(null)}
          onRemove={removeSection}
        />
      ) : null}
    </div>
    </SiteCopyProvider>
  );
}
