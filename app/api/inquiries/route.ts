import { NextResponse } from "next/server";
import { saveInquiry } from "@/backend/save-inquiry";

/** Receives the inquiry form and stores the message. */
export async function POST(request: Request) {
  const result = await saveInquiry(await request.json().catch(() => null));

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ status: "ok" });
}
