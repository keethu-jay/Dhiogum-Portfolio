import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { savePage } from "@/backend/save-page";

/** Receives a page from the visual editor and stores it. */
export async function POST(request: Request) {
  const result = await savePage(await request.json().catch(() => null));

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  revalidatePath(result.path);
  return NextResponse.json({ status: "ok" });
}
