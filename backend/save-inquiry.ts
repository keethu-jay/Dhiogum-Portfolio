import { inquiryLimits } from "@/backend/content-types";
import { addInquiry, readMailMode, updateInquiryMail } from "@/backend/inquiry-log";
import { sendInquiryEmail } from "@/backend/send-inquiry";
import { readSiteCopy } from "@/backend/site-copy";
import { canPublish } from "@/backend/supabase";

/**
 * Saves one inquiry first, then emails it.
 * A failed email never removes the saved message.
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

  const copy = await readSiteCopy();
  const name = readText(form.get("name"), inquiryLimits.name);
  const email = readText(form.get("email"), inquiryLimits.email);
  const message = readText(form.get("message"), inquiryLimits.message);

  if (!name || !emailPattern.test(email)) {
    return {
      ok: false,
      status: 400,
      error: copy.inquiryNeedName,
    };
  }

  const files = form.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
  if (files.length > 3) {
    return { ok: false, status: 400, error: copy.inquiryTooMany };
  }

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      return { ok: false, status: 400, error: "Attach picture files only." };
    }

    if (file.size > maxFile) {
      return { ok: false, status: 400, error: copy.inquiryTooBig };
    }
  }

  const id = crypto.randomUUID();
  const stored = await addInquiry({
    id,
    name,
    email,
    message,
    createdAt: new Date().toISOString(),
    files: files.map((file) => file.name),
    emailStatus: "",
    emailError: "",
    emailSentAt: "",
  });

  if (!stored) {
    return { ok: false, status: 502, error: "The message could not be saved." };
  }

  const mode = await readMailMode();
  const mailed = await sendInquiryEmail({ name, email, message, files, mode });
  await updateInquiryMail(id, mailed.ok ? "sent" : "failed", mailed.error);

  return { ok: true };
}
