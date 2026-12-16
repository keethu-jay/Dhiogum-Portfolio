import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { createPage, deletePage } from "@/backend/menu";

/** Adds or removes a page the editor created. Built-in pages cannot be removed. */
export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { label?: unknown } | null;
  const label = typeof body?.label === "string" ? body.label : "";
  const created = await createPage(label);

  if (!created.ok) {
    return NextResponse.json({ error: created.error }, { status: created.status });
  }

  revalidatePath("/");
  revalidatePath(created.path);
  return NextResponse.json({ path: created.path });
}

export async function DELETE(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { path?: unknown } | null;
  const path = typeof body?.path === "string" ? body.path : "";
  const removed = await deletePage(path);

  if (!removed.ok) {
    return NextResponse.json({ error: removed.error }, { status: removed.status });
  }

  revalidatePath("/");
  revalidatePath(path);
  return NextResponse.json({ ok: true });
}
