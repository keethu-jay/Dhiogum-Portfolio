import { NextResponse } from "next/server";
import { saveInquiry } from "@/backend/save-inquiry";

/** Receives the inquiry form, emails it, and stores a copy when the table exists. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Add your name and a valid email." }, { status: 400 });
  }

  const result = await saveInquiry(form);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ status: "ok" });
}
