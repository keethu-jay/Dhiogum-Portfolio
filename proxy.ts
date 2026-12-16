import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Same name as backend/editor-auth. Kept here so the proxy does not load the password code. */
const editorCookie = "dhiogo_edit";

function keepsEditorSignIn(pathname: string) {
  return (
    pathname === "/edit" ||
    pathname.endsWith("/edit") ||
    pathname.startsWith("/puck") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next")
  );
}

function clearEditorCookie(response: NextResponse) {
  response.cookies.set({
    name: editorCookie,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

/**
 * Opens the visual editor when an address ends in /edit.
 * /about/edit is drawn by the editor route, while the address bar still says /about/edit.
 * A direct visit to /puck goes back to the home page, so the editor is always reached through /edit.
 * Opening a normal page forgets the editor sign-in, so the next /edit asks for the password.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (req.method === "GET" && (pathname === "/edit" || pathname.endsWith("/edit"))) {
    const publicPath = pathname.slice(0, -"/edit".length);
    const url = req.nextUrl.clone();
    url.pathname = `/puck${publicPath}`;
    return NextResponse.rewrite(url);
  }

  if (req.method === "GET" && pathname.startsWith("/puck")) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  const openingPublicPage = req.method === "GET" && req.headers.get("sec-fetch-dest") === "document" && !keepsEditorSignIn(pathname);
  if (openingPublicPage && req.cookies.has(editorCookie)) {
    return clearEditorCookie(NextResponse.next());
  }

  return NextResponse.next();
}
