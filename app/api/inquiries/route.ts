import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { inquiryLimited } from "@/backend/inquiry-limit";
import { deleteInquiry } from "@/backend/inquiry-log";
import { saveInquiry } from "@/backend/save-inquiry";

/** Receives the inquiry form, emails it, and stores a copy when the table exists. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Add your name and a valid email." }, { status: 400 });
  }

  const trap = form.get("company");
  if (typeof trap === "string" && trap.trim().length > 0) {
    return NextResponse.json({ status: "ok" });
  }

  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (inquiryLimited(address)) {
    return NextResponse.json({ error: "Please wait a few minutes before sending another message." }, { status: 429 });
  }

  const result = await saveInquiry(form);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ status: "ok" });
}

/** Deletes one saved inquiry. Artwork and site pictures are left alone. */
export async function DELETE(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  if (!body || typeof body.id !== "string" || body.id.length === 0) {
    return NextResponse.json({ error: "That message could not be deleted." }, { status: 400 });
  }

  const removed = await deleteInquiry(body.id);
  if (!removed) {
    return NextResponse.json({ error: "That message could not be deleted." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
