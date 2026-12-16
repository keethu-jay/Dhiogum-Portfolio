import { getSupabase } from "@/backend/supabase";

/** Inquiries saved for the editor, plus how those inquiries are emailed. */

const bucket = "site";
const listFile = "inquiries.json";
const mailFile = "inquiry-mail.json";

export type MailMode = "full" | "notice";

export type StoredInquiry = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  files: string[];
};

async function ready() {
  const supabase = getSupabase();
  if (!supabase) return null;
  const created = await supabase.storage.createBucket(bucket, { public: false });
  if (created.error && !/already exists/i.test(created.error.message)) return null;
  return supabase;
}

function isInquiry(value: unknown): value is StoredInquiry {
  if (!value || typeof value !== "object") return false;
  const item = value as StoredInquiry;
  return typeof item.id === "string" && typeof item.name === "string" && typeof item.email === "string" && typeof item.message === "string" && typeof item.createdAt === "string" && Array.isArray(item.files);
}

export async function listInquiries() {
  const supabase = getSupabase();
  if (!supabase) return [];
  const downloaded = await supabase.storage.from(bucket).download(listFile);
  if (downloaded.error) return [];

  try {
    const parsed = JSON.parse(await downloaded.data.text()) as { items?: unknown };
    if (!Array.isArray(parsed.items)) return [];
    return parsed.items.filter(isInquiry);
  } catch {
    return [];
  }
}

export async function addInquiry(item: StoredInquiry) {
  const supabase = await ready();
  if (!supabase) return false;
  const items = [item, ...(await listInquiries())].slice(0, 200);
  const uploaded = await supabase.storage.from(bucket).upload(listFile, JSON.stringify({ items }), {
    upsert: true,
    contentType: "application/json",
  });
  return !uploaded.error;
}

export async function readMailMode(): Promise<MailMode> {
  const supabase = getSupabase();
  if (!supabase) return "full";
  const downloaded = await supabase.storage.from(bucket).download(mailFile);
  if (downloaded.error) return "full";

  try {
    const parsed = JSON.parse(await downloaded.data.text()) as { mode?: unknown };
    return parsed.mode === "notice" ? "notice" : "full";
  } catch {
    return "full";
  }
}

export async function saveMailMode(mode: MailMode) {
  const supabase = await ready();
  if (!supabase) return false;
  const uploaded = await supabase.storage.from(bucket).upload(mailFile, JSON.stringify({ mode }), {
    upsert: true,
    contentType: "application/json",
  });
  return !uploaded.error;
}
