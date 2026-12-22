import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { findInquiry, readMailMode, updateInquiryMail } from "@/backend/inquiry-log";
import { sendInquiryEmail } from "@/backend/send-inquiry";

/** Sends one saved inquiry again. The editor password is required. */
export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  if (!body || typeof body.id !== "string") {
    return NextResponse.json({ error: "That inquiry could not be sent." }, { status: 400 });
  }

  const inquiry = await findInquiry(body.id);
  if (!inquiry) return NextResponse.json({ error: "That inquiry is not saved." }, { status: 404 });

  const mailed = await sendInquiryEmail({
    name: inquiry.name,
    email: inquiry.email,
    message: inquiry.message,
    files: [],
    mode: await readMailMode(),
  });
  await updateInquiryMail(inquiry.id, mailed.ok ? "sent" : "failed", mailed.error, mailed.id);
  if (!mailed.ok) return NextResponse.json({ error: mailed.error || "The email could not be sent." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
