import { inquiryLimits } from "@/backend/content-types";
import { addInquiry, readMailMode } from "@/backend/inquiry-log";
import { sendInquiryEmail } from "@/backend/send-inquiry";
import { canPublish, getSupabase } from "@/backend/supabase";

/**
 * Emails one inquiry, then stores a copy when the inquiries table exists.
 * Name and email are required. Up to three small pictures can be attached.
 */

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxFile = 2_000_000;

export type SaveInquiryResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

function readText(value: FormDataEntryValue | null, max: number) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, max);
}

export async function saveInquiry(form: FormData): Promise<SaveInquiryResult> {
  if (!canPublish()) {
    return {
      ok: false,
      status: 503,
      error: "Inquiries are not being sent yet. Add the Supabase URL and secret key to .env.",
    };
  }

  const name = readText(form.get("name"), inquiryLimits.name);
  const email = readText(form.get("email"), inquiryLimits.email);
  const message = readText(form.get("message"), inquiryLimits.message);

  if (!name || !emailPattern.test(email)) {
    return {
      ok: false,
      status: 400,
      error: "Add your name and a valid email.",
    };
  }

  const files = form.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
  if (files.length > 3) {
    return { ok: false, status: 400, error: "Attach up to 3 pictures." };
  }

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      return { ok: false, status: 400, error: "Attach picture files only." };
    }

    if (file.size > maxFile) {
      return { ok: false, status: 400, error: "Each picture should be smaller than 2 MB." };
    }
  }

  const stored = await addInquiry({
    id: crypto.randomUUID(),
    name,
    email,
    message,
    createdAt: new Date().toISOString(),
    files: files.map((file) => file.name),
  });

  const supabase = getSupabase();
  if (supabase) {
    await supabase.from("inquiries").insert({ name, email, message });
  }

  const mode = await readMailMode();
  const mailed = await sendInquiryEmail({ name, email, message, files, mode });
  if (!stored && !mailed.ok) {
    return { ok: false, status: 502, error: mailed.error };
  }

  return { ok: true };
}
