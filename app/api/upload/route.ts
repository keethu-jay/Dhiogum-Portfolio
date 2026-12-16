import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { getSupabase } from "@/backend/supabase";

const bucket = "updates";

/** Stores one picture for an update. The editor password is required. */
export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const supabase = getSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");

  if (!(file instanceof File) || !file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Choose a picture file." }, { status: 400 });
  }

  if (file.size > 8_000_000) {
    return NextResponse.json({ error: "Use a picture smaller than 8 MB." }, { status: 400 });
  }

  const created = await supabase.storage.createBucket(bucket, { public: true });
  if (created.error && !/already exists/i.test(created.error.message)) {
    return NextResponse.json({ error: "Supabase could not store pictures yet." }, { status: 500 });
  }

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-|-$/g, "");
  const path = `${Date.now()}-${safeName || "picture"}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const uploaded = await supabase.storage.from(bucket).upload(path, bytes, {
    contentType: file.type,
    upsert: false,
  });

  if (uploaded.error) {
    return NextResponse.json({ error: "Supabase could not store that picture." }, { status: 500 });
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
