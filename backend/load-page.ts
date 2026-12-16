import { cache } from "react";
import { isEditablePath, menuPath } from "@/backend/menu";
import { isSitePath, isStoredPage, starterPages, type PageData } from "@/backend/pages";
import { getSupabase } from "@/backend/supabase";

/**
 * Loads one page for an address such as /about.
 * A saved copy in Supabase wins. Otherwise the starter copy is used,
 * including when Supabase is not connected yet or the tables have not been created.
 * Wrapped in cache so the browser tab title and the page body share one read.
 */
async function readPage(path: string): Promise<PageData | null> {
  if (path === menuPath || !isEditablePath(path)) {
    return null;
  }

  const starter = isSitePath(path) ? starterPages[path] : null;
  const supabase = getSupabase();

  if (!supabase) {
    return starter;
  }

  const { data, error } = await supabase
    .from("pages")
    .select("data")
    .eq("path", path)
    .maybeSingle();

  if (error || !isStoredPage(data?.data)) {
    return starter;
  }

  return data.data;
}

export const loadPage = cache(readPage);
