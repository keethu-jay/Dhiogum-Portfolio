"use client";

import type { Data } from "@puckeditor/core";
import { Puck } from "@puckeditor/core";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { sitePages } from "@/backend/pages";
import { editorConfig } from "@/frontend/editor/config";
import { HomeCarousel } from "@/frontend/components/home-carousel";
import { PortfolioAlbum } from "@/frontend/components/portfolio-album";
import { ThesisSlideshow } from "@/frontend/components/thesis-slideshow";

/** Editing stays on a computer. Phones get a short note instead of the editor. */
const desktopQuery = "(min-width: 1024px)";

function editHref(path: string) {
  return path === "/" ? "/edit" : `${path}/edit`;
}

/** The page visitors already see, drawn inside the editor so the canvas is not an empty grey field. */
function EditorCanvas({ path, children }: { path: string; children: ReactNode }) {
  return (
    <div className="min-h-full bg-black text-[#FAF7F2]">
      {path === "/" ? <HomeCarousel /> : null}
      {path === "/portfolio" ? <PortfolioAlbum /> : null}
      {children}
      {path === "/portfolio/thesis" ? <ThesisSlideshow /> : null}
    </div>
  );
}

/**
 * The visual editor for one page, with links to edit the other pages.
 * Every change is written to the pages table in Supabase.
 */
export function Editor({ path, data }: { path: string; data: Data }) {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const [status, setStatus] = useState("Edits save to the site database.");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!desktop) {
      return;
    }

    const previousColor = document.body.style.color;
    const previousBackground = document.body.style.background;
    document.body.style.color = "#181818";
    document.body.style.background = "#f5f5f5";

    return () => {
      document.body.style.color = previousColor;
      document.body.style.background = previousBackground;
    };
  }, [desktop]);

  useEffect(() => {
    return () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
      }
    };
  }, []);

  const config = useMemo(() => {
    const next = {
      ...editorConfig,
      root: {
        ...editorConfig.root,
        render: (props: { children?: ReactNode }) => (
          <EditorCanvas path={path}>{props.children}</EditorCanvas>
        ),
      },
    };

    return next as typeof editorConfig;
  }, [path]);

  async function persist(next: Data) {
    setStatus("Saving…");
    const response = await fetch("/api/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: next, path }),
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setStatus(body?.error ?? "Could not save this page.");
      return;
    }

    setStatus("Saved");
  }

  function schedule(next: Data) {
    if (timer.current) {
      window.clearTimeout(timer.current);
    }

    timer.current = window.setTimeout(() => {
      void persist(next);
    }, 700);
  }

  if (desktop === null) {
    return <main className="min-h-svh bg-black" />;
  }

  if (!desktop) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-black px-6 text-center text-[#FAF7F2]">
        <p className="font-display text-3xl font-bold">Editing is available on a desktop.</p>
        <Link href={path} className="border-[3px] border-[#FAF7F2] px-4 py-2 font-display text-lg font-bold">
          Back
        </Link>
      </main>
    );
  }

  return (
    <div
      className="flex h-dvh flex-col"
      style={{ color: "#181818", background: "#f5f5f5", fontSize: "16px" }}
    >
      <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#dcdcdc] bg-white px-4 py-3">
        {sitePages.map((page) => {
          const current = page.path === path;

          return (
            <Link
              key={page.path}
              href={editHref(page.path)}
              aria-current={current ? "page" : undefined}
              className={`text-base font-bold ${current ? "underline" : ""}`}
              style={{ color: "#181818", paddingLeft: page.parent ? "0.75rem" : undefined }}
            >
              {page.label}
            </Link>
          );
        })}
        <span className="ml-auto text-sm" style={{ color: "#5a5a5a" }}>
          {status}
        </span>
      </nav>
      <div className="min-h-0 flex-1">
        <Puck
          config={config}
          data={data}
          height="100%"
          headerTitle={sitePages.find((page) => page.path === path)?.label ?? "Edit"}
          onChange={schedule}
          onPublish={(next) => {
            if (timer.current) {
              window.clearTimeout(timer.current);
            }
            void persist(next);
          }}
        />
      </div>
    </div>
  );
}
