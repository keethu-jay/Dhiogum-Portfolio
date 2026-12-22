/** Header vases and the About portrait. Saving requires the editor password. */
import { NextResponse } from "next/server";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { pictureProblem } from "@/backend/picture-check";
import { readSiteImages, saveSiteImage, type SiteImage } from "@/backend/db/site-images";
import { removeStoredPicture, storePicture } from "@/backend/picture-files";

const keys = new Set(["header-vases", "about-portrait"]);

export async function GET() {
  return NextResponse.json({ images: await readSiteImages() });
}

export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const key = typeof form?.get("key") === "string" ? String(form.get("key")) : "";
  const file = form?.get("file");
  if (!keys.has(key) || !(file instanceof File)) {
    return NextResponse.json({ error: "Choose a picture file." }, { status: 400 });
  }

  const problem = pictureProblem(file, 8_000_000);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  const current = (await readSiteImages()).find((image) => image.key === key);
  const stored = await storePicture(key, file);
  if ("error" in stored) return NextResponse.json({ error: stored.error }, { status: 500 });

  const next: SiteImage = {
    key,
    imageUrl: stored.url,
    alt: current?.alt ?? "",
    crop: current?.crop ?? null,
  };
  const saved = await saveSiteImage(next);
  if (saved) return NextResponse.json({ error: saved }, { status: 500 });
  if (current?.imageUrl) await removeStoredPicture(current.imageUrl);
  return NextResponse.json({ image: next });
}

export async function PATCH(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { key?: unknown; crop?: unknown; remove?: unknown } | null;
  const key = typeof body?.key === "string" ? body.key : "";
  if (!keys.has(key)) return NextResponse.json({ error: "That picture could not be updated." }, { status: 400 });

  const current = (await readSiteImages()).find((image) => image.key === key);
  if (!current) return NextResponse.json({ error: "That picture is not on the site." }, { status: 404 });

  if (body?.remove === true) {
    const saved = await saveSiteImage({ ...current, imageUrl: "" });
    if (saved) return NextResponse.json({ error: saved }, { status: 500 });
    if (current.imageUrl) await removeStoredPicture(current.imageUrl);
    return NextResponse.json({ image: { ...current, imageUrl: "" } });
  }

  const crop = body?.crop && typeof body.crop === "object" ? (body.crop as SiteImage["crop"]) : current.crop;
  const saved = await saveSiteImage({ ...current, crop });
  if (saved) return NextResponse.json({ error: saved }, { status: 500 });
  return NextResponse.json({ image: { ...current, crop } });
}
