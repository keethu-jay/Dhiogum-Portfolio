import { getSupabase } from "@/backend/supabase";

const bucket = "artwork";

/** Free-plan file storage. Database size is a separate 500 MB limit and is not this number. */
export const storageLimitBytes = 1_000_000_000;

/** A new file name every time, so a replaced picture is not kept by the browser cache. */
export function picturePath(id: string, type: string) {
  const extension = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return `${id}-${Date.now().toString(36)}.${extension}`;
}

export function storagePathFromUrl(url: string) {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const at = url.indexOf(marker);
  if (at < 0) return null;
  return decodeURIComponent(url.slice(at + marker.length));
}

export async function storePicture(id: string, file: File) {
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase is not configured." };
  const path = picturePath(id, file.type);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const uploaded = await supabase.storage.from(bucket).upload(path, bytes, {
    contentType: file.type,
    upsert: false,
  });
  if (uploaded.error) {
    const full = /quota|full|limit|payload|maximum/i.test(uploaded.error.message);
    return { error: full ? "Storage is full. The picture is still here so you can try again." : "The picture could not be stored. It is still here so you can try again." };
  }
  return { url: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl };
}

export async function removeStoredPicture(url: string) {
  const path = storagePathFromUrl(url);
  const supabase = getSupabase();
  if (!path || !supabase) return;
  await supabase.storage.from(bucket).remove([path]);
}

export async function storageUsed() {
  const supabase = getSupabase();
  if (!supabase) return null;
  let bytes = 0;
  for (const name of ["artwork", "updates"]) {
    const listed = await supabase.storage.from(name).list("", { limit: 1000 });
    if (listed.error) continue;
    for (const item of listed.data ?? []) {
      const size = item.metadata && typeof item.metadata === "object" ? Number((item.metadata as { size?: unknown }).size) : 0;
      if (Number.isFinite(size)) bytes += size;
    }
  }
  return bytes;
}
