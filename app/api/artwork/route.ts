/** Reads and saves the artwork catalog. Saving requires the editor password. */
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { AlbumSettings, CatalogWork } from "@/backend/artwork";
import { loadCatalog, saveCatalog } from "@/backend/catalog";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { pictureProblem } from "@/backend/picture-check";
import { removeStoredPicture, storePicture } from "@/backend/picture-files";
import { isPaint } from "@/frontend/components/palette";

function readCrop(value: unknown) {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const crop = value as { x?: unknown; y?: unknown; zoom?: unknown };
  const number = (input: unknown, fallback: number, min: number, max: number) => {
    const parsed = typeof input === "number" ? input : Number.NaN;
    if (!Number.isFinite(parsed)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, parsed));
  };

  return {
    x: number(crop.x, 0.5, 0, 1),
    y: number(crop.y, 0.5, 0, 1),
    zoom: number(crop.zoom, 1, 1, 3),
  };
}

function readAlbum(value: unknown) {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const album = value as { crop?: unknown; frame?: unknown; border?: unknown };
  const frame = album.frame as { width?: unknown; height?: unknown; locked?: unknown } | undefined;
  const border = album.border as { color?: unknown; width?: unknown; padding?: unknown } | undefined;
  const width = typeof frame?.width === "number" ? Math.round(frame.width) : undefined;
  const height = typeof frame?.height === "number" ? Math.round(frame.height) : undefined;
  const color = typeof border?.color === "string" && (isPaint(border.color) || border.color.startsWith("var(")) ? border.color : undefined;
  const thickness = typeof border?.width === "number" ? Math.min(40, Math.max(0, Math.round(border.width))) : undefined;
  const padding = typeof border?.padding === "number" ? Math.min(80, Math.max(0, Math.round(border.padding))) : undefined;
  const locked = typeof frame?.locked === "boolean" ? frame.locked : undefined;

  return {
    crop: readCrop(album.crop),
    frame:
      width && height && width >= 40 && height >= 40 && width <= 4000 && height <= 4000
        ? locked === undefined
          ? { width, height }
          : { width, height, locked }
        : undefined,
    border:
      color || thickness !== undefined || padding !== undefined
        ? {
            color: color ?? "panel",
            width: thickness ?? 0,
            ...(padding !== undefined ? { padding } : {}),
          }
        : undefined,
  };
}

function mergeAlbum(current: AlbumSettings | undefined, value: unknown): AlbumSettings | undefined {
  if (value === undefined) {
    return current;
  }

  const next = readAlbum(value);
  if (!next) {
    return current;
  }

  const border =
    next.border || current?.border
      ? {
          color: next.border?.color ?? current?.border?.color ?? "panel",
          width: next.border?.width ?? current?.border?.width ?? 0,
          padding: next.border?.padding ?? current?.border?.padding ?? 0,
        }
      : undefined;

  return {
    crop: next.crop ?? current?.crop,
    frame: next.frame ?? current?.frame,
    border,
  };
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/portfolio");
  revalidatePath("/portfolio/thesis");
}

/** The pictures currently on the site. */
export async function GET() {
  return NextResponse.json({ works: await loadCatalog() });
}

/** Adds one picture and places it in the portfolio grid. */
export async function POST(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const width = Number(form?.get("width"));
  const height = Number(form?.get("height"));
  const replaceId = typeof form?.get("replaceId") === "string" ? String(form.get("replaceId")) : "";
  const group = form?.get("group") === "thesis" ? "thesis" : "portfolio";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a picture file." }, { status: 400 });
  }

  const problem = pictureProblem(file, 8_000_000);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  const works = await loadCatalog();

  if (replaceId) {
    const current = works.find((item) => item.id === replaceId);
    if (!current) return NextResponse.json({ error: "That picture is not on the site." }, { status: 404 });
    const storedFile = await storePicture(replaceId, file);
    if ("error" in storedFile) return NextResponse.json({ error: storedFile.error }, { status: 500 });
    const next = works.map((item) =>
      item.id === replaceId
        ? {
            ...item,
            src: storedFile.url,
            width: Number.isFinite(width) && width > 0 ? Math.round(width) : item.width,
            height: Number.isFinite(height) && height > 0 ? Math.round(height) : item.height,
          }
        : item,
    );
    const stored = await saveCatalog(next);
    if (stored) return NextResponse.json({ error: stored }, { status: 500 });
    await removeStoredPicture(current.src);
    refresh();
    revalidatePath(`/portfolio/work/${replaceId}`);
    return NextResponse.json({ works: next });
  }

  const base = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  let id = base || "picture";
  if (works.some((item) => item.id === id)) {
    id = `${id}-${Date.now().toString(36)}`;
  }

  const storedFile = await storePicture(id, file);
  if ("error" in storedFile) {
    return NextResponse.json({ error: storedFile.error }, { status: 500 });
  }

  const next: CatalogWork = {
    id,
    src: storedFile.url,
    width: Number.isFinite(width) && width > 0 ? Math.round(width) : 1600,
    height: Number.isFinite(height) && height > 0 ? Math.round(height) : 1200,
    title: "title",
    year: "year",
    medium: "medium",
    group,
  };
  const stored = await saveCatalog([...works, next]);
  if (stored) {
    return NextResponse.json({ error: stored }, { status: 500 });
  }

  refresh();
  return NextResponse.json({ work: next, works: [...works, next] });
}

/** Changes the title, year, or medium on one picture. */
export async function PATCH(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: unknown;
    title?: unknown;
    year?: unknown;
    medium?: unknown;
    crop?: unknown;
    album?: unknown;
    homeFocalId?: unknown;
    orders?: unknown;
    thesisFrame?: unknown;
    copyBorder?: unknown;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "That picture could not be updated." }, { status: 400 });
  }

  const works = await loadCatalog();

  if (body.copyBorder) {
    const parsed = readAlbum({ border: body.copyBorder });
    if (!parsed?.border) {
      return NextResponse.json({ error: "That picture could not be updated." }, { status: 400 });
    }
    const next = works.map((item) => {
      if (item.group !== "thesis") return item;
      return {
        ...item,
        album: {
          crop: item.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 },
          frame: item.album?.frame ?? { width: item.width, height: item.height },
          border: parsed.border,
        },
      };
    });
    const stored = await saveCatalog(next);
    if (stored) return NextResponse.json({ error: stored }, { status: 500 });
    refresh();
    return NextResponse.json({ works: next });
  }

  if (body.thesisFrame) {
    const parsed = readAlbum(body.thesisFrame);
    if (!parsed?.frame && !parsed?.border) {
      return NextResponse.json({ error: "That picture could not be updated." }, { status: 400 });
    }
    const next = works.map((item) => {
      if (item.group !== "thesis") return item;
      return {
        ...item,
        album: {
          crop: item.album?.crop ?? { x: 0.5, y: 0.5, zoom: 1 },
          frame: parsed?.frame ?? item.album?.frame ?? { width: item.width, height: item.height },
          border: parsed?.border ?? item.album?.border ?? { color: "line", width: 3 },
        },
      };
    });
    const stored = await saveCatalog(next);
    if (stored) return NextResponse.json({ error: stored }, { status: 500 });
    refresh();
    return NextResponse.json({ works: next });
  }

  if (typeof body.homeFocalId === "string") {
    // An empty id clears the star so the reel opens on the first picture.
    if (body.homeFocalId !== "" && !works.some((item) => item.id === body.homeFocalId)) {
      return NextResponse.json({ error: "That picture is not on the site." }, { status: 404 });
    }
    const next = works.map((item) => ({
      ...item,
      homeFocal: body.homeFocalId !== "" && item.id === body.homeFocalId,
    }));
    const stored = await saveCatalog(next);
    if (stored) return NextResponse.json({ error: stored }, { status: 500 });
    refresh();
    return NextResponse.json({ works: next });
  }

  if (Array.isArray(body.orders)) {
    const ranks = new Map<string, number>();
    for (const row of body.orders) {
      if (!row || typeof row !== "object") continue;
      const id = (row as { id?: unknown }).id;
      const order = (row as { order?: unknown }).order;
      if (typeof id === "string" && typeof order === "number" && Number.isFinite(order)) {
        ranks.set(id, Math.min(500, Math.max(0, Math.round(order))));
      }
    }
    const next = works.map((item) => (ranks.has(item.id) ? { ...item, order: ranks.get(item.id) } : item));
    const stored = await saveCatalog(next);
    if (stored) return NextResponse.json({ error: stored }, { status: 500 });
    refresh();
    return NextResponse.json({ works: next });
  }

  if (typeof body.id !== "string") {
    return NextResponse.json({ error: "That picture could not be updated." }, { status: 400 });
  }

  const index = works.findIndex((item) => item.id === body.id);
  if (index < 0) {
    return NextResponse.json({ error: "That picture is not on the site." }, { status: 404 });
  }

  const current = works[index];
  const next = works.slice();
  next[index] = {
    ...current,
    title: typeof body.title === "string" ? body.title.trim().slice(0, 80) : current.title,
    year: typeof body.year === "string" ? body.year.trim().slice(0, 40) : current.year,
    medium: typeof body.medium === "string" ? body.medium.trim().slice(0, 80) : current.medium,
    crop: readCrop(body.crop) ?? current.crop,
    album: mergeAlbum(current.album, body.album),
  };

  const stored = await saveCatalog(next);
  if (stored) {
    return NextResponse.json({ error: stored }, { status: 500 });
  }

  refresh();
  revalidatePath(`/portfolio/work/${body.id}`);
  return NextResponse.json({ work: next[index] });
}

/** Removes one picture from the grid. The file on disk is left in place. */
export async function DELETE(request: Request) {
  if (!(await editorIsSignedIn())) {
    return NextResponse.json({ error: "Sign in to edit." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  if (!body || typeof body.id !== "string") {
    return NextResponse.json({ error: "That picture could not be removed." }, { status: 400 });
  }

  const works = await loadCatalog();
  const removed = works.find((item) => item.id === body.id);
  const next = works.filter((item) => item.id !== body.id);
  if (!removed) {
    return NextResponse.json({ error: "That picture is not on the site." }, { status: 404 });
  }

  const stored = await saveCatalog(next);
  if (!stored) await removeStoredPicture(removed.src);
  if (stored) {
    return NextResponse.json({ error: stored }, { status: 500 });
  }

  refresh();
  return NextResponse.json({ works: next });
}
