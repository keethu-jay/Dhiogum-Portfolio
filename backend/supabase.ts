import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The connection to Supabase.
 * Import this only from server code: page loading and the save routes.
 * The secret key can publish pages and store inquiries. The publishable key can only read pages.
 */

function readEnv(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

function supabaseUrl() {
  return readEnv("NEXT_PUBLIC_SUPABASE_URL");
}

function secretKey() {
  return readEnv("SUPABASE_SECRET_KEY");
}

function publishableKey() {
  return readEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
}

let cached: SupabaseClient | null | undefined;

export function canPublish() {
  return Boolean(supabaseUrl() && secretKey());
}

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) {
    return cached;
  }

  const url = supabaseUrl();
  const key = secretKey() ?? publishableKey();

  if (!url || !key) {
    cached = null;
    return cached;
  }

  try {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
      },
    });
  } catch {
    cached = null;
  }

  return cached;
}

/** Postgres and the Supabase API use different codes for "that table does not exist yet". */
export function isMissingTable(code: string | undefined) {
  return code === "42P01" || code === "PGRST205";
}
