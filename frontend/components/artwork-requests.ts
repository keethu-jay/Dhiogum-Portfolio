/** The browser's calls to /api/artwork, shared by the reel, the portfolio, the thesis page, and the editor menus. */
import type { CatalogWork } from "@/backend/artwork";
import { shrinkPicture } from "@/frontend/components/shrink-picture";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

/** The new picture list, or the reason there is none. */
async function readSaved(response: Response) {
  const payload = (await response.json().catch(() => null)) as { works?: CatalogWork[]; error?: string } | null;
  return { works: response.ok ? payload?.works : undefined, error: payload?.error };
}

/** The pictures on the site now, or null when the reply has no list. */
export async function fetchWorks() {
  const response = await fetch("/api/artwork");
  const body = (await response.json()) as { works?: CatalogWork[] };
  return Array.isArray(body.works) ? body.works : null;
}

/** Shrinks one picture and sends it. Throws if the picture cannot be read or sent. */
export async function uploadPicture(file: File, fields: { group?: "thesis"; replaceId?: string } = {}) {
  const shrunk = await shrinkPicture(file);
  const body = new FormData();
  body.set("file", shrunk.file);
  body.set("width", String(shrunk.width));
  body.set("height", String(shrunk.height));
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return readSaved(await fetch("/api/artwork", { method: "POST", body }));
}

export async function deletePicture(id: string) {
  return readSaved(
    await fetch("/api/artwork", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }),
  );
}

/** Saves a change without waiting for it. onFail runs if it was not stored. */
export function patchArtwork(change: unknown, onFail: () => void = noteSaveFailed) {
  void fetch("/api/artwork", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  })
    .then((response) => {
      if (!response.ok) onFail();
    })
    .catch(() => onFail());
}
