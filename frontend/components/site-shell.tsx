"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { HomeViewProvider, HomeViewSwitch } from "@/frontend/components/home-view";
import { SiteMenu } from "@/frontend/components/site-menu";

const phoneKey = "dhiogo-phone-frame";

/** Site name and the corner menu, wrapped around every public page. */
export function SiteShell({
  path,
  children,
}: {
  path: string;
  children: ReactNode;
}) {
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    setPhone(window.localStorage.getItem(phoneKey) === "1");
  }, []);

  function togglePhone() {
    setPhone((current) => {
      const next = !current;
      window.localStorage.setItem(phoneKey, next ? "1" : "0");
      return next;
    });
  }

  const frame = phone
    ? "site-shell-phone relative mx-auto w-full max-w-[420px] border-x-[3px] border-line"
    : "relative w-full";
  const height =
    path === "/"
      ? "flex h-svh flex-col overflow-hidden"
      : "flex min-h-full flex-1 flex-col";

  return (
    <HomeViewProvider>
    <div className={`${frame} ${height}`}>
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
        .site-shell-phone .site-menu-panel {
          position: absolute;
          top: 100%;
          right: 0;
          bottom: auto;
          left: 0;
          width: auto;
          max-height: calc(100svh - 8rem);
          transform: translateY(-120%);
          justify-content: flex-start;
        }
        .site-shell-phone .site-menu-panel[data-open="true"] {
          transform: translateY(0);
        }
        .reel-scroll-hint {
          color: #faf7f2;
          font-size: 2.75rem;
          line-height: 1;
          opacity: 0.4;
          text-shadow: 0 0 16px #000;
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
      <header className="relative z-50 border-b-[3px] border-line bg-background">
        <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <Link href="/" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Dhiogo Machado
            </Link>
            <HomeViewSwitch />
            <button
              type="button"
              aria-pressed={phone}
              onClick={togglePhone}
              className={`border-[3px] px-2 py-1 text-sm font-bold sm:text-base ${
                phone
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground bg-transparent text-foreground"
              }`}
            >
              Phone
            </button>
          </div>
          <SiteMenu path={path} phone={phone} />
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
    </HomeViewProvider>
  );
}
