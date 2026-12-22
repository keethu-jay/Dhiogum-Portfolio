"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { MenuItem } from "@/backend/menu";
import { SiteWords, useSiteCopy } from "@/frontend/components/site-copy";
import { LiveText } from "@/frontend/components/inline-text";

/** Portfolio stays highlighted on a picture page. Thesis is only the thesis page. */
function pageIsCurrent(pagePath: string, path: string) {
  if (pagePath === "/") {
    return path === "/";
  }

  if (pagePath === "/portfolio") {
    return path === "/portfolio" || path.startsWith("/portfolio/work");
  }

  return path === pagePath || path.startsWith(`${pagePath}/`);
}

/** Corner control. The page list drops from the top on a phone and from the right on a computer. */
export function SiteMenu({
  path,
  menu,
  hrefFor,
  onRename,
  board = false,
}: {
  path: string;
  menu: MenuItem[];
  hrefFor?: (path: string) => string;
  onRename?: (path: string, label: string) => void;
  /** Editor artboard is scaled, so the open menu is drawn on the real window. */
  board?: boolean;
}) {
  const href = hrefFor ?? ((pagePath: string) => pagePath);
  const router = useRouter();
  const { copy, save } = useSiteCopy();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const clicks = useRef(0);
  const wait = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const [tone, setTone] = useState<CSSProperties>({});
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) {
    setSeenPath(path);
    setOpen(false);
  }
  const pages = menu.filter((page) => page.parent === null && page.visible);
  const itemCount = pages.reduce(
    (total, page) => total + 1 + menu.filter((item) => item.parent === page.path && item.visible).length,
    0,
  );

  function readTone() {
    if (!board || !buttonRef.current) return;
    const style = getComputedStyle(buttonRef.current);
    const accent = style.getPropertyValue("--accent").trim() || "var(--accent)";
    const ink = style.getPropertyValue("--accent-foreground").trim() || "var(--accent-foreground)";
    setTone({ background: accent, color: ink, ["--accent" as string]: accent, ["--accent-foreground" as string]: ink });
  }

  function arm(pagePath: string) {
    clicks.current += 1;
    if (wait.current) window.clearTimeout(wait.current);
    const seen = clicks.current;
    wait.current = window.setTimeout(() => {
      if (seen === 1 && clicks.current === 1) router.push(href(pagePath));
      clicks.current = 0;
    }, 280);
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    const first = document.querySelector<HTMLElement>("#site-menu a, #site-menu [role='link']");
    first?.focus();

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function pageName(pagePath: string, label: string, className: string, current: boolean) {
    if (!onRename) {
      return (
        <Link href={href(pagePath)} aria-current={current ? "page" : undefined} className={className}>
          {label}
        </Link>
      );
    }

    return (
      <div
        role="link"
        tabIndex={0}
        className={`${className} cursor-pointer`}
        onClick={(event) => {
          if (event.target instanceof HTMLElement && event.target.isContentEditable) return;
          arm(pagePath);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !(event.target instanceof HTMLElement && event.target.isContentEditable)) {
            router.push(href(pagePath));
          }
        }}
      >
        <LiveText as="span" text={label} onCommit={(next) => onRename(pagePath, next)} />
      </div>
    );
  }

  const layer = (
    <>
      <button
        type="button"
        aria-label={copy.closeMenu}
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
        className={`${board ? "fixed inset-0 z-[70]" : "fixed inset-0 z-30"} bg-ink/60 ${open ? "block" : "hidden"}`}
      />
      <nav
        id="site-menu"
        data-open={open ? "true" : "false"}
        inert={!open}
        style={{ ...(board ? tone : {}), ["--menu-count" as string]: String(Math.max(itemCount, 1)) }}
        className={
          board
            ? "site-menu-panel fixed inset-y-0 right-0 z-[80] flex h-dvh w-[min(28rem,42vw)] flex-col overflow-hidden bg-accent px-10 py-16 text-accent-foreground"
            : "site-menu-panel absolute inset-x-0 top-full z-40 flex min-h-[calc(100svh-5.5rem)] max-h-[calc(100svh-5.5rem)] flex-col overflow-hidden bg-accent px-6 py-8 text-accent-foreground sm:fixed sm:inset-y-0 sm:right-0 sm:left-auto sm:top-0 sm:h-auto sm:max-h-none sm:min-h-0 sm:w-[min(28rem,42vw)] sm:px-10 sm:py-16"
        }
      >
        <div className="site-menu-list">
          {pages.map((page) => {
            const current = pageIsCurrent(page.path, path);
            const children = menu.filter((item) => item.parent === page.path && item.visible);
            const titleClass = `site-menu-item font-display font-bold leading-none tracking-tight ${
              current ? "underline decoration-[3px] underline-offset-8" : ""
            }`;

            return (
              <div key={page.path} className="site-menu-group">
                {pageName(page.path, page.label, titleClass, current)}
                {children.map((child) => {
                  const childCurrent = pageIsCurrent(child.path, path);
                  const childClass = `site-menu-child font-display font-bold leading-none tracking-tight ${
                    childCurrent ? "underline decoration-[3px] underline-offset-8" : ""
                  }`;
                  return <div key={child.path}>{pageName(child.path, child.label, childClass, childCurrent)}</div>;
                })}
              </div>
            );
          })}
        </div>
      </nav>
    </>
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => {
          readTone();
          setOpen((current) => !current);
        }}
        className="site-menu-toggle relative z-50 inline-flex min-h-11 items-center gap-3 bg-background px-2 py-1 font-display text-lg font-bold sm:text-xl"
      >
        <span className="sr-only">{open ? copy.closeMenu : copy.menuLabel}</span>
        <span aria-hidden="true" className="flex w-8 flex-col gap-1.5">
          <span className="h-[3px] w-full bg-foreground" />
          <span className="h-[3px] w-full bg-foreground" />
          <span className="h-[3px] w-full bg-foreground" />
        </span>
        <span
          aria-hidden="true"
          className="hidden sm:inline"
          onMouseDown={save ? (event) => event.stopPropagation() : undefined}
          onClick={save ? (event) => event.stopPropagation() : undefined}
        >
          <SiteWords field="menuLabel" />
        </span>
      </button>
      {board && mounted ? createPortal(layer, document.body) : layer}
    </>
  );
}
