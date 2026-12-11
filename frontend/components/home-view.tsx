"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/** High contrast is the plain reel. Less abstract is the reel with the bench. */
export type HomeView = "contrast" | "gallery";

const HomeViewContext = createContext<{
  view: HomeView;
  setView: (view: HomeView) => void;
} | null>(null);

const storageKey = "dhiogo-home-view";

export function HomeViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<HomeView>("gallery");

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === "contrast" || saved === "gallery") {
      setView(saved);
    }
  }, []);

  function choose(next: HomeView) {
    setView(next);
    window.localStorage.setItem(storageKey, next);
  }

  return (
    <HomeViewContext.Provider value={{ view, setView: choose }}>
      {children}
    </HomeViewContext.Provider>
  );
}

export function useHomeView() {
  const value = useContext(HomeViewContext);

  if (!value) {
    return { view: "gallery" as HomeView, setView: () => undefined };
  }

  return value;
}

/** Sits beside the site name and swaps the two home prototypes. */
export function HomeViewSwitch() {
  const { view, setView } = useHomeView();

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={view === "contrast"}
        onClick={() => setView("contrast")}
        className={`border-[3px] px-2 py-1 text-sm font-bold sm:text-base ${
          view === "contrast"
            ? "border-foreground bg-foreground text-background"
            : "border-foreground bg-transparent text-foreground"
        }`}
      >
        High contrast
      </button>
      <button
        type="button"
        aria-pressed={view === "gallery"}
        onClick={() => setView("gallery")}
        className={`border-[3px] px-2 py-1 text-sm font-bold sm:text-base ${
          view === "gallery"
            ? "border-foreground bg-foreground text-background"
            : "border-foreground bg-transparent text-foreground"
        }`}
      >
        Less abstract
      </button>
    </div>
  );
}
