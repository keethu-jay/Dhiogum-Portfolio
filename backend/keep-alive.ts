import { getSupabase } from "@/backend/supabase";

/** One tiny read so the free Supabase project stays active. Returns nothing from the row. */
export async function pingDatabase() {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from("pages").select("path").limit(1);
  return !error;
}
