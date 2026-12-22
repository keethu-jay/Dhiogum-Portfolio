"use client";

/** Site words context. The editor can save a word and show it live. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { defaultSiteCopy, type SiteCopy, type SiteWordField } from "@/backend/site-words";
import { LiveText } from "@/frontend/components/inline-text";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

const SiteCopyContext = createContext<{
  copy: SiteCopy;
  save?: (patch: Partial<SiteCopy>) => void;
}>({ copy: defaultSiteCopy });

/** Shares the site name and contact line, and saves edits from the editor. */
export function SiteCopyProvider({
  initial,
  editable = false,
  children,
}: {
  initial: SiteCopy;
  editable?: boolean;
  children: ReactNode;
}) {
  const [copy, setCopy] = useState(initial);
  const latest = useRef(initial);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    latest.current = copy;
  }, [copy]);

  function save(patch: Partial<SiteCopy>) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setCopy(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void fetch("/api/site-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(latest.current),
      }).then((response) => {
        if (!response.ok) noteSaveFailed();
      }).catch(() => noteSaveFailed());
    }, 400);
  }

  return <SiteCopyContext.Provider value={{ copy, save: editable ? save : undefined }}>{children}</SiteCopyContext.Provider>;
}

export function useSiteCopy() {
  return useContext(SiteCopyContext);
}

/** One shared phrase. Double-click edits it when this screen can save. */
export function SiteWords({
  field,
  className,
  as = "span",
}: {
  field: SiteWordField;
  className?: string;
  as?: "p" | "h1" | "h2" | "span" | "div";
}) {
  const { copy, save } = useSiteCopy();
  return <LiveText as={as} className={className} text={copy[field]} onCommit={save ? (value) => save({ [field]: value }) : undefined} />;
}
