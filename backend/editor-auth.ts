import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { canPublish, getSupabase, isMissingTable } from "@/backend/supabase";

/**
 * The editor password lives in Supabase as a hash.
 * A signed cookie remembers a successful sign-in. Changing the password
 * bumps token_version, so older cookies stop working.
 */

export const editorCookieName = "dhiogo_edit";
export const editorCookieMaxAge = 60 * 60 * 24 * 14;

type AccessRow = {
  password_hash: string;
  token_version: number;
};

const passwordBucket = "editor-access";
const passwordFile = "password.json";

function readStoredRow(value: unknown): AccessRow | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const row = value as AccessRow;
  if (typeof row.password_hash !== "string") {
    return null;
  }

  return {
    password_hash: row.password_hash,
    token_version: Number(row.token_version) || 1,
  };
}

function signingKey() {
  return process.env.SUPABASE_SECRET_KEY?.trim() ?? "";
}

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function passwordMatches(password: string, stored: string) {
  const [kind, saltHex, hashHex] = stored.split(":");
  if (kind !== "scrypt" || !saltHex || !hashHex) {
    return false;
  }

  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), 32);
  const expected = Buffer.from(hashHex, "hex");
  if (actual.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(actual, expected);
}

function sign(body: string) {
  return createHmac("sha256", signingKey()).update(body).digest("base64url");
}

export function sessionValue(tokenVersion: number) {
  const body = Buffer.from(
    JSON.stringify({ exp: Date.now() + editorCookieMaxAge * 1000, tokenVersion }),
  ).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function sessionVersion(token: string | undefined) {
  if (!token || !signingKey()) {
    return null;
  }

  const dot = token.lastIndexOf(".");
  if (dot < 1) {
    return null;
  }

  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = sign(body);
  const actual = Buffer.from(signature);
  const wanted = Buffer.from(expected);

  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as {
      exp?: number;
      tokenVersion?: number;
    };
    if (!payload.exp || payload.exp < Date.now() || typeof payload.tokenVersion !== "number") {
      return null;
    }
    return payload.tokenVersion;
  } catch {
    return null;
  }
}

async function readPasswordFile(): Promise<AccessRow | "missing" | "error"> {
  const supabase = getSupabase();
  if (!supabase) {
    return "error";
  }

  const created = await supabase.storage.createBucket(passwordBucket, { public: false });
  if (created.error && !/already exists/i.test(created.error.message)) {
    return "error";
  }

  const downloaded = await supabase.storage.from(passwordBucket).download(passwordFile);
  if (downloaded.error) {
    if (/not found|404/i.test(downloaded.error.message)) {
      return "missing";
    }
    return "error";
  }

  try {
    const parsed = JSON.parse(await downloaded.data.text()) as unknown;
    return readStoredRow(parsed) ?? "missing";
  } catch {
    return "error";
  }
}

async function writePasswordFile(row: AccessRow) {
  const supabase = getSupabase();
  if (!supabase) {
    return "Supabase is not configured.";
  }

  const created = await supabase.storage.createBucket(passwordBucket, { public: false });
  if (created.error && !/already exists/i.test(created.error.message)) {
    return "Supabase could not store the editor password.";
  }

  const uploaded = await supabase.storage.from(passwordBucket).upload(passwordFile, JSON.stringify(row), {
    upsert: true,
    contentType: "application/json",
  });

  return uploaded.error ? "Supabase could not store the editor password." : null;
}

export async function readEditorAccess(): Promise<AccessRow | "missing" | "unconfigured" | "error"> {
  if (!canPublish()) {
    return "unconfigured";
  }

  const supabase = getSupabase();
  if (!supabase) {
    return "unconfigured";
  }

  const { data, error } = await supabase
    .from("editor_access")
    .select("password_hash, token_version")
    .eq("id", 1)
    .maybeSingle();

  const fromTable = !error && data ? readStoredRow(data) : null;
  if (fromTable) {
    return fromTable;
  }

  if (error && !isMissingTable(error.code)) {
    return "error";
  }

  return readPasswordFile();
}

export async function editorIsSignedIn() {
  const jar = await cookies();
  const version = sessionVersion(jar.get(editorCookieName)?.value);
  if (version === null) {
    return false;
  }

  const row = await readEditorAccess();
  return typeof row !== "string" && row.token_version === version;
}

export async function saveEditorPassword(password: string) {
  const supabase = getSupabase();
  const current = await readEditorAccess();

  if (!supabase || current === "unconfigured") {
    return { ok: false as const, error: "Supabase is not configured." };
  }

  if (current === "error") {
    return { ok: false as const, error: "Supabase could not read the editor password." };
  }

  const tokenVersion = current === "missing" ? 1 : current.token_version + 1;
  const next = {
    password_hash: hashPassword(password),
    token_version: tokenVersion,
  };
  const stored = await writePasswordFile(next);
  if (stored) {
    return { ok: false as const, error: stored };
  }

  await supabase.from("editor_access").upsert({
    id: 1,
    password_hash: next.password_hash,
    token_version: tokenVersion,
    updated_at: new Date().toISOString(),
  });

  return { ok: true as const, tokenVersion };
}
