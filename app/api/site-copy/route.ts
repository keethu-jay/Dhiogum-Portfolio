import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { saveSiteCopy, readSiteCopy } from "@/backend/site-copy";
import type { SiteCopy } from "@/backend/site-words";

/** The shared name, menu word, and contact line. */
export async function GET() {
  return NextResponse.json(await readSiteCopy());
}

export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Partial<SiteCopy> | null;
  const saved = await saveSiteCopy(body ?? {});
  if (!saved) {
    return NextResponse.json({ error: "Those words could not be saved." }, { status: 500 });
  }

  return NextResponse.json(saved);
}
