import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { editorCookieName } from "@/backend/editor-auth";
import { countViewer } from "@/backend/viewers";

const seenCookie = "dhiogo_viewer";

/** Counts a browser once. Later visits from that browser are not counted again. */
export async function POST(request: Request) {
  const jar = await cookies();
  if (jar.get(seenCookie) || jar.get(editorCookieName)) {
    return NextResponse.json({ counted: false });
  }

  const body = (await request.json().catch(() => null)) as { path?: unknown } | null;
  await countViewer(typeof body?.path === "string" ? body.path : "/");
  const response = NextResponse.json({ counted: true });
  response.cookies.set(seenCookie, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
