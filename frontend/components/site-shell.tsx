"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { MenuItem } from "@/backend/menu";
import { SitePicture } from "@/frontend/components/site-picture";
import { SiteWords } from "@/frontend/components/site-copy";
import { SiteMenu } from "@/frontend/components/site-menu";
import { ViewPing } from "@/frontend/components/view-ping";
import { editHref } from "@/frontend/editor/edit-href";

/** Site name and the corner menu, wrapped around every public page. */
export function SiteShell({
  path,
  menu,
  children,
  className = "",
  style,
  board = false,
  onEditLook,
  onRename,
}: {
  path: string;
  menu: MenuItem[];
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Editor artboard: a desktop page, not the full monitor height. */
  board?: boolean;
  /** When set, the site name opens the color and font popup instead of leaving the editor. */
  onEditLook?: (anchor: { top: number; left: number }) => void;
  /** Double-click a menu name to rename that page. */
  onRename?: (path: string, label: string) => void;
}) {
  // Layout breakpoints follow this page width, including the scaled editor board.
  const frame = "relative w-full @container";
  const height =
    path === "/"
      ? board
        ? "flex h-[900px] flex-col overflow-hidden"
        : "flex h-dvh flex-col overflow-hidden"
      : board
        ? "flex min-h-[900px] flex-1 flex-col"
        : "flex min-h-full flex-1 flex-col";
  const nameClass =
    "inline-flex items-center gap-4 font-display text-2xl font-bold tracking-tight text-foreground sm:gap-6 sm:text-3xl";

  return (
    <div className={`${frame} ${height} ${className}`} style={style}>
      <style>{`
        .site-menu-panel { transform: translateY(-120%); transition: transform 280ms ease; }
        .site-menu-panel[data-open="true"] { transform: translateY(0); }
        @media (min-width: 640px) {
          .site-menu-panel { transform: translateX(100%); }
          .site-menu-panel[data-open="true"] { transform: translateX(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .site-menu-panel { transition: none; }
        }
        .reel-scroll-hint {
          color: var(--foreground);
          font-size: 2.75rem;
          line-height: 1;
          opacity: 0.4;
          text-shadow: 0 0 16px var(--ink);
        }
        .reel-scroll-hint-left { animation: reel-nudge-left 1.5s ease-in-out infinite; }
        .reel-scroll-hint-right { animation: reel-nudge-right 1.5s ease-in-out infinite; }
        @keyframes reel-nudge-left {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-10px); }
        }
        @keyframes reel-nudge-right {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(10px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .reel-scroll-hint-left, .reel-scroll-hint-right { animation: none; }
        }
      `}</style>
      <header className="relative z-50 border-b-[3px] border-[color:var(--rule)] bg-background">
        <div className="flex items-center justify-between gap-8 px-5 py-4 sm:gap-16 sm:px-10 sm:py-6">
          {board && !onEditLook ? (
            <span className={nameClass}>
              <SiteWords field="name" />
              <SitePicture imageKey="header-vases" editing={board} wrapClass="w-fit items-start" className="header-vases h-8 w-auto object-contain sm:h-11" />
            </span>
          ) : onEditLook ? (
            <button
              type="button"
              className={nameClass}
              aria-label="Edit colors and font"
              onMouseDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                onEditLook({ top: box.bottom + 8, left: box.left });
              }}
            >
              <SiteWords field="name" />
              <SitePicture imageKey="header-vases" editing={board} wrapClass="w-fit items-start" className="header-vases h-8 w-auto object-contain sm:h-11" />
            </button>
          ) : (
            <Link href="/" className={nameClass}>
              <SiteWords field="name" />
              <SitePicture imageKey="header-vases" editing={board} wrapClass="w-fit items-start" className="header-vases h-8 w-auto object-contain sm:h-11" />
            </Link>
          )}
          <SiteMenu path={path} menu={menu} hrefFor={onEditLook || board ? editHref : undefined} onRename={onRename} board={board} />
        </div>
      </header>
      {board ? null : <ViewPing />}
      <main className="relative flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
