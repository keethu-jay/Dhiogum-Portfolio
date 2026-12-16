import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { savePage } from "@/backend/save-page";

/** Receives a page from the visual editor and stores it. */
export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const result = await savePage(await request.json().catch(() => null));

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  revalidatePath(result.path);
  return NextResponse.json({ status: "ok" });
}
