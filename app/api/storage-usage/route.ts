import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { storageLimitBytes, storageUsed } from "@/backend/picture-files";

/** How much picture storage the site is using. */
export async function GET() {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const bytes = await storageUsed();
  if (bytes == null) return NextResponse.json({ error: "Storage could not be read." }, { status: 500 });
  return NextResponse.json({ bytes, limit: storageLimitBytes });
}
