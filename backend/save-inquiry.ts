import { inquiryLimits } from "@/backend/content-types";
import { pictureProblem } from "@/backend/picture-check";
import { addInquiry, readMailMode, updateInquiryMail } from "@/backend/inquiry-log";
import { sendInquiryEmail } from "@/backend/send-inquiry";
import { readSiteCopy } from "@/backend/site-copy";
import { emailPattern } from "@/backend/email-pattern";
import { canPublish } from "@/backend/supabase";

/**
 * Saves one inquiry first, then emails it.
 * A failed email never removes the saved message.
 */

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
    const problem = pictureProblem(file, maxFile);
    if (problem) {
      return { ok: false, status: 400, error: file.size > maxFile ? copy.inquiryTooBig : "Attach picture files only." };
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
    emailId: "",
  });

  if (!stored) {
    return { ok: false, status: 502, error: "The message could not be saved." };
  }

  const mode = await readMailMode();
  const mailed = await sendInquiryEmail({ name, email, message, files, mode });
  await updateInquiryMail(id, mailed.ok ? "sent" : "failed", mailed.error, mailed.id);

  return { ok: true };
}
