import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { loadMenu, saveMenu, type MenuItem } from "@/backend/menu";

/** The public menu order. Saving it requires the editor password. */
export async function GET() {
  return NextResponse.json({ items: await loadMenu() });
}

export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { items?: unknown } | null;
  if (!body || !Array.isArray(body.items)) {
    return NextResponse.json({ error: "The menu is not valid." }, { status: 400 });
  }

  const saved = await saveMenu(body.items as MenuItem[]);
  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: 500 });
  }

  return NextResponse.json({ items: saved.items });
}
