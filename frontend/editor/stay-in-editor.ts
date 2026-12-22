"use client";

/** Keeps editor links inside the editor instead of opening the public page. */
import { useEffect } from "react";
import { editHref } from "@/frontend/editor/edit-href";

function isEditorPath(path: string) {
  return path === "/edit" || path.endsWith("/edit") || path === "/settings";
}

function editorVersion(path: string) {
  if (path === "/" || path === "/about" || path === "/inquiries" || path === "/portfolio" || path === "/portfolio/thesis") {
    return editHref(path);
  }

  if (path.startsWith("/portfolio/work/")) {
    return editHref("/portfolio");
  }

  return editHref("/");
}

/**
 * Browser Back inside the editor stays on an editor address.
 * Back from the edit home itself still leaves the editor.
 */
export function useStayInEditor() {
  useEffect(() => {
    const here = window.location.pathname;

    function onPop() {
      const next = window.location.pathname;
      if (isEditorPath(next) || here === "/edit") {
        return;
      }

      const target = editorVersion(next);
      if (target !== next) {
        window.location.replace(target);
      }
    }

    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
}
