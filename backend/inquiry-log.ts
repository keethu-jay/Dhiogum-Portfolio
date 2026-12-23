import { getSupabase } from "@/backend/supabase";

/** Inquiries saved for the editor, plus how those inquiries are emailed. */

export type MailMode = "full" | "notice";

export type StoredInquiry = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  files: string[];
  emailStatus: "sent" | "failed" | "";
  emailError: string;
  emailSentAt: string;
  emailId: string;
};

function fromRow(row: {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
  files?: unknown;
  email_status?: string | null;
  email_error?: string | null;
  email_sent_at?: string | null;
  email_id?: string | null;
  answers?: unknown;
}): StoredInquiry {
  const answers = row.answers && typeof row.answers === "object" ? (row.answers as { emailId?: unknown }) : null;
  const fallbackId = typeof answers?.emailId === "string" ? answers.emailId : "";
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    message: row.message,
    createdAt: row.created_at,
    files: Array.isArray(row.files) ? row.files.filter((file): file is string => typeof file === "string") : [],
    emailStatus: row.email_status === "sent" || row.email_status === "failed" ? row.email_status : "",
    emailError: row.email_error ?? "",
    emailSentAt: row.email_sent_at ?? "",
    emailId: row.email_id || fallbackId,
  };
}

function missingEmailId(error: { message?: string } | null) {
  return Boolean(error?.message?.includes("email_id"));
}

export async function listInquiries() {
  const supabase = getSupabase();
  if (!supabase) return [];
  const columns = "id, name, email, message, created_at, files, answers, email_status, email_error, email_sent_at";
  const first = await supabase
    .from("inquiries")
    .select(`${columns}, email_id`)
    .order("created_at", { ascending: false })
    .limit(200);

  const listed = missingEmailId(first.error)
    ? await supabase.from("inquiries").select(columns).order("created_at", { ascending: false }).limit(200)
    : first;

  if (listed.error || !listed.data) return [];
  return listed.data.map(fromRow);
}

export async function addInquiry(item: StoredInquiry) {
  const supabase = getSupabase();
  if (!supabase) return false;
  const row = {
    id: item.id,
    name: item.name,
    email: item.email,
    message: item.message,
    created_at: item.createdAt,
    files: item.files,
    answers: { name: item.name, email: item.email, message: item.message, emailId: item.emailId },
    email_status: item.emailStatus || null,
    email_error: item.emailError || null,
    email_sent_at: item.emailSentAt || null,
  };
  const saved = await supabase.from("inquiries").insert({ ...row, email_id: item.emailId || null });
  if (!saved.error) return true;
  if (!missingEmailId(saved.error)) return false;
  const retry = await supabase.from("inquiries").insert(row);
  return !retry.error;
}

export async function updateInquiryMail(id: string, status: "sent" | "failed", error: string, emailId = "") {
  const supabase = getSupabase();
  if (!supabase) return false;
  const patch = {
    email_status: status,
    email_error: error || null,
    email_sent_at: status === "sent" ? new Date().toISOString() : null,
  };
  const saved = await supabase
    .from("inquiries")
    .update({ ...patch, email_id: emailId || null })
    .eq("id", id);
  if (!saved.error) return true;
  if (!missingEmailId(saved.error)) return false;

  const current = await supabase.from("inquiries").select("answers").eq("id", id).maybeSingle();
  const answers = current.data?.answers && typeof current.data.answers === "object" ? current.data.answers : {};
  const retry = await supabase
    .from("inquiries")
    .update({ ...patch, answers: { ...answers, emailId } })
    .eq("id", id);
  return !retry.error;
}

export async function findInquiry(id: string) {
  const items = await listInquiries();
  return items.find((item) => item.id === id) ?? null;
}

/**
 * Inquiry pictures are emailed, not kept in Storage.
 * If a stored path ever starts with inquiry-, remove only that file.
 * Artwork and site pictures never use that prefix.
 */
async function removeInquiryFiles(files: string[]) {
  const supabase = getSupabase();
  if (!supabase) return;
  const paths = files
    .map((file) => {
      const marker = "/storage/v1/object/public/artwork/";
      const at = file.indexOf(marker);
      const path = at >= 0 ? decodeURIComponent(file.slice(at + marker.length)) : file;
      return path.startsWith("inquiry-") ? path : null;
    })
    .filter((path): path is string => Boolean(path));
  if (paths.length === 0) return;
  await supabase.storage.from("artwork").remove(paths);
}

/** Removes one inquiry row and any inquiry-prefixed files stored for it. */
export async function deleteInquiry(id: string) {
  const inquiry = await findInquiry(id);
  if (!inquiry) return false;
  await removeInquiryFiles(inquiry.files);
  const supabase = getSupabase();
  if (!supabase) return false;
  const removed = await supabase.from("inquiries").delete().eq("id", id);
  return !removed.error;
}

export async function readMailMode(): Promise<MailMode> {
  const supabase = getSupabase();
  if (!supabase) return "full";
  const setting = await supabase.from("site_settings").select("value").eq("key", "mailMode").maybeSingle();
  if (!setting.error && setting.data?.value === "notice") return "notice";
  return "full";
}

export async function saveMailMode(mode: MailMode) {
  const supabase = getSupabase();
  if (!supabase) return false;
  const saved = await supabase.from("site_settings").upsert({ key: "mailMode", value: mode });
  return !saved.error;
}
