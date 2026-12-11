import { inquiryLimits } from "@/backend/content-types";
import { canPublish, getSupabase, isMissingTable } from "@/backend/supabase";

/**
 * Stores one inquiry.
 * The form in the browser checks the fields too. This check is the one that counts,
 * because anyone can send a request straight to the save address.
 */

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SaveInquiryResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

function readText(value: unknown, max: number) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, max);
}

function readRecord(input: unknown) {
  if (!input || typeof input !== "object") {
    return {};
  }

  return input as { name?: unknown; email?: unknown; message?: unknown };
}

export async function saveInquiry(input: unknown): Promise<SaveInquiryResult> {
  if (!canPublish()) {
    return {
      ok: false,
      status: 503,
      error:
        "Inquiries are not being saved yet. Add the Supabase URL and secret key to .env.",
    };
  }

  const payload = readRecord(input);
  const name = readText(payload.name, inquiryLimits.name);
  const email = readText(payload.email, inquiryLimits.email);
  const message = readText(payload.message, inquiryLimits.message);

  if (!name || !emailPattern.test(email) || message.length < 2) {
    return {
      ok: false,
      status: 400,
      error: "Add a name, a valid email, and a short message.",
    };
  }

  const supabase = getSupabase();

  if (!supabase) {
    return { ok: false, status: 503, error: "Supabase is not configured." };
  }

  const { error } = await supabase.from("inquiries").insert({
    name,
    email,
    message,
  });

  if (error) {
    return {
      ok: false,
      status: 500,
      error: isMissingTable(error.code)
        ? "The inquiries table is missing. Run backend/database.sql in the Supabase SQL editor."
        : "The message could not be saved.",
    };
  }

  return { ok: true };
}
