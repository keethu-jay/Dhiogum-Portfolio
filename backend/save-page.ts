import { isEditablePath } from "@/backend/menu";
import { isStoredPage } from "@/backend/pages";
import { writeBackup } from "@/backend/backup";
import { canPublish, getSupabase, isMissingTable } from "@/backend/supabase";

/**
 * Writes one page to Supabase.
 * Requires the secret key. The publishable key is allowed to read pages, not to change them.
 */

export type SavePageResult =
  | { ok: true; path: string }
  | { ok: false; status: number; error: string };

function readRecord(input: unknown) {
  if (!input || typeof input !== "object") {
    return null;
  }

  return input as { path?: unknown; data?: unknown };
}

export async function savePage(input: unknown): Promise<SavePageResult> {
  if (!canPublish()) {
    return {
      ok: false,
      status: 503,
      error:
        "Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY before publishing. On Vercel, set the same values in the project settings.",
    };
  }

  const payload = readRecord(input);

  if (!payload || typeof payload.path !== "string" || payload.path === "/__menu" || !isEditablePath(payload.path)) {
    return {
      ok: false,
      status: 400,
      error: "That address cannot be saved.",
    };
  }

  if (!isStoredPage(payload.data)) {
    return { ok: false, status: 400, error: "The page data is not valid." };
  }

  const supabase = getSupabase();

  if (!supabase) {
    return { ok: false, status: 503, error: "Supabase is not configured." };
  }

  const { error } = await supabase.from("pages").upsert({
    path: payload.path,
    data: payload.data,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    await writeBackup(`page-${payload.path.replace(/\W+/g, "-")}-${Date.now()}.json`, JSON.stringify(payload.data));
    return {
      ok: false,
      status: 500,
      error: isMissingTable(error.code)
        ? "The pages table is missing. Run backend/database.sql in the Supabase SQL editor."
        : "Supabase could not save this page.",
    };
  }

  return { ok: true, path: payload.path };
}
