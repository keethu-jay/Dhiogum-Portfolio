import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { verifyMail } from "@/backend/send-inquiry";

/** Checks the mail connection when Settings opens. */
export async function GET() {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const checked = await verifyMail();
  return NextResponse.json(checked);
}
