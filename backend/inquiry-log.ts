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
}): StoredInquiry {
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
  };
}

export async function listInquiries() {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("inquiries")
    .select("id, name, email, message, created_at, files, email_status, email_error, email_sent_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) return [];
  return data.map(fromRow);
}

export async function addInquiry(item: StoredInquiry) {
  const supabase = getSupabase();
  if (!supabase) return false;
  const saved = await supabase.from("inquiries").insert({
    id: item.id,
    name: item.name,
    email: item.email,
    message: item.message,
    created_at: item.createdAt,
    files: item.files,
    answers: { name: item.name, email: item.email, message: item.message },
    email_status: item.emailStatus || null,
    email_error: item.emailError || null,
    email_sent_at: item.emailSentAt || null,
  });
  return !saved.error;
}

export async function updateInquiryMail(id: string, status: "sent" | "failed", error: string) {
  const supabase = getSupabase();
  if (!supabase) return false;
  const saved = await supabase
    .from("inquiries")
    .update({
      email_status: status,
      email_error: error || null,
      email_sent_at: status === "sent" ? new Date().toISOString() : null,
    })
    .eq("id", id);
  return !saved.error;
}

export async function findInquiry(id: string) {
  const items = await listInquiries();
  return items.find((item) => item.id === id) ?? null;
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
