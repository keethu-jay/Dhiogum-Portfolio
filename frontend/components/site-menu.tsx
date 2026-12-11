"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sitePages } from "@/backend/pages";
import { ColorShuffle } from "@/frontend/components/color-shuffle";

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
export function SiteMenu({ path, phone = false }: { path: string; phone?: boolean }) {
  const [open, setOpen] = useState(false);
  const pages = sitePages.filter((page) => page.inNav && page.parent === null);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((current) => !current)}
        className="relative z-50 inline-flex items-center gap-3 bg-background px-2 py-1 font-display text-lg font-bold sm:text-xl"
      >
        <span className="sr-only">{open ? "Close menu" : "Menu"}</span>
        <span aria-hidden="true" className="flex w-8 flex-col gap-1.5">
          <span className="h-[3px] w-full bg-foreground" />
          <span className="h-[3px] w-full bg-foreground" />
          <span className="h-[3px] w-full bg-foreground" />
        </span>
        <span aria-hidden="true" className={phone ? "hidden" : "hidden sm:inline"}>
          Menu
        </span>
      </button>
      <button
        type="button"
        aria-label="Close menu"
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
        className={
          phone
            ? `absolute inset-x-0 top-full z-30 h-svh bg-black/60 ${open ? "block" : "hidden"}`
            : `fixed inset-0 z-30 bg-black/60 ${open ? "block" : "hidden"}`
        }
      />
      <nav
        id="site-menu"
        data-open={open ? "true" : "false"}
        data-phone={phone ? "true" : "false"}
        inert={!open}
        className={
          phone
            ? "site-menu-panel absolute inset-x-0 top-full z-40 flex max-h-[calc(100svh-8rem)] flex-col gap-5 overflow-y-auto bg-accent px-6 py-8 text-accent-foreground"
            : "site-menu-panel absolute inset-x-0 top-full z-40 flex max-h-[calc(100svh-5.5rem)] flex-col gap-6 overflow-y-auto bg-accent px-6 py-8 text-accent-foreground sm:fixed sm:inset-y-0 sm:right-0 sm:left-auto sm:top-0 sm:max-h-none sm:w-[min(28rem,42vw)] sm:justify-center sm:px-10 sm:py-28"
        }
      >
        {pages.map((page) => {
          const current = pageIsCurrent(page.path, path);
          const children = sitePages.filter((item) => item.parent === page.path);

          return (
            <div key={page.path} className="flex flex-col gap-4">
              <Link
                href={page.path}
                aria-current={current ? "page" : undefined}
                className={`font-display font-bold leading-none tracking-tight ${
                  phone ? "text-3xl" : "text-4xl sm:text-5xl"
                } ${current ? "underline decoration-[3px] underline-offset-8" : ""}`}
              >
                {page.label}
              </Link>
              {children.map((child) => {
                const childCurrent = pageIsCurrent(child.path, path);

                return (
                  <Link
                    key={child.path}
                    href={child.path}
                    aria-current={childCurrent ? "page" : undefined}
                    className={`pl-6 font-display text-xl font-bold leading-none tracking-tight ${
                      phone ? "" : "sm:pl-10 sm:text-3xl"
                    } ${childCurrent ? "underline decoration-[3px] underline-offset-8" : ""}`}
                  >
                    {child.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
        <div className="pt-4">
          <ColorShuffle />
        </div>
      </nav>
    </>
  );
}
