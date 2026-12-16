import { NextResponse } from "next/server";
import {
  editorCookieMaxAge,
  editorCookieName,
  passwordMatches,
  readEditorAccess,
  sessionValue,
} from "@/backend/editor-auth";

/** Checks the editor password and stores a signed cookie. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  const row = await readEditorAccess();

  if (row === "unconfigured") {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  if (row === "missing") {
    return NextResponse.json({ error: "The editor password is not set yet." }, { status: 503 });
  }

  if (row === "error" || !passwordMatches(password, row.password_hash)) {
    return NextResponse.json({ error: "That password is not right." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: editorCookieName,
    value: sessionValue(row.token_version),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: editorCookieMaxAge,
  });
  return response;
}
