import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Opens the visual editor when an address ends in /edit.
 * /about/edit is drawn by the editor route, while the address bar still says /about/edit.
 * A direct visit to /puck goes back to the home page, so the editor is always reached through /edit.
 */
export function proxy(req: NextRequest) {
  if (req.method !== "GET") {
    return NextResponse.next();
  }

  const editSuffix = "/edit";

  if (req.nextUrl.pathname.endsWith(editSuffix)) {
    const publicPath = req.nextUrl.pathname.slice(0, -editSuffix.length);
    return NextResponse.rewrite(new URL(`/puck${publicPath}`, req.url));
  }

  if (req.nextUrl.pathname.startsWith("/puck")) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}
