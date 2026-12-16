import { NextResponse } from "next/server";
import { editorCookieName } from "@/backend/editor-auth";

/** Forgets the editor sign-in. The next /edit asks for the password. */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: editorCookieName,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
