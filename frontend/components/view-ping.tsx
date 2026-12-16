"use client";

import { useEffect } from "react";

/** Asks the server to count this browser once, the first time the public site opens. */
export function ViewPing() {
  useEffect(() => {
    void fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: window.location.pathname }),
    });
  }, []);

  return null;
}
