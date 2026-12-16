"use client";

import { useEffect } from "react";

function isEditorPath(path: string) {
  return path === "/edit" || path.endsWith("/edit") || path === "/settings";
}

function editorVersion(path: string) {
  if (path === "/" || path === "/about" || path === "/inquiries" || path === "/portfolio" || path === "/portfolio/thesis") {
    return path === "/" ? "/edit" : `${path}/edit`;
  }

  if (path.startsWith("/portfolio/work/")) {
    return "/portfolio/edit";
  }

  return "/edit";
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
