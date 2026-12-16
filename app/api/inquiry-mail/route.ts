import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { saveMailMode, type MailMode } from "@/backend/inquiry-log";

/** Saves whether inquiries are emailed in full or as a short notice. */
export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { mode?: unknown } | null;
  const mode: MailMode = body?.mode === "notice" ? "notice" : "full";
  const saved = await saveMailMode(mode);
  if (!saved) {
    return NextResponse.json({ error: "That choice could not be saved." }, { status: 500 });
  }

  return NextResponse.json({ mode });
}
