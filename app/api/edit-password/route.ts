import { NextResponse } from "next/server";
import {
  editorCookieMaxAge,
  editorCookieName,
  editorIsSignedIn,
  passwordMatches,
  readEditorAccess,
  saveEditorPassword,
  sessionValue,
} from "@/backend/editor-auth";

/** Replaces the editor password after the current one is confirmed. */
export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to change the password." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { current?: unknown; next?: unknown } | null;
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";

  if (next.length < 8) {
    return NextResponse.json({ error: "Use at least 8 characters." }, { status: 400 });
  }

  const row = await readEditorAccess();
  if (typeof row === "string" || !passwordMatches(current, row.password_hash)) {
    return NextResponse.json({ error: "The current password is not right." }, { status: 401 });
  }

  const saved = await saveEditorPassword(next);
  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: editorCookieName,
    value: sessionValue(saved.tokenVersion),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: editorCookieMaxAge,
  });
  return response;
}
