import nodemailer from "nodemailer";

/**
 * Emails one inquiry to the studio address.
 * The visitor is Reply-To. The app password is never logged.
 */

const studio = "dhiogoceramics@gmail.com";

export type MailResult = {
  ok: boolean;
  error: string;
  accepted: string[];
  rejected: string[];
  messageId: string;
};

function addressList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === "string") return [item];
    if (item && typeof item === "object" && "address" in item && typeof item.address === "string") return [item.address];
    return [];
  });
}

export function mailLooksSent(result: { accepted?: unknown; rejected?: unknown; messageId?: unknown }, recipient: string) {
  const accepted = addressList(result.accepted).map((item) => item.toLowerCase());
  const rejected = addressList(result.rejected);
  return accepted.includes(recipient.toLowerCase()) && rejected.length === 0 && typeof result.messageId === "string" && result.messageId.length > 0;
}

function transport() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export async function verifyMail() {
  const mailer = transport();
  if (!mailer) return { ok: false as const, error: "Email is not set up yet." };
  try {
    await mailer.verify();
    return { ok: true as const, error: "" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Email is not working.";
    return { ok: false as const, error: message.replace(/pass(word)?[^ ]*/gi, "password") };
  }
}

export async function sendInquiryEmail(input: {
  name: string;
  email: string;
  message: string;
  files: File[];
  mode: "full" | "notice";
}): Promise<MailResult> {
  const mailer = transport();
  if (!mailer) {
    return { ok: false, error: "Email is not set up yet.", accepted: [], rejected: [], messageId: "" };
  }

  const attachments = [];
  for (const file of input.files) {
    attachments.push({
      filename: file.name,
      content: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    });
  }

  try {
    const result = await mailer.sendMail({
      from: process.env.GMAIL_USER,
      to: studio,
      replyTo: input.email,
      subject: input.mode === "notice" ? "New inquiry in the portfolio editor" : "Inquiry from the portfolio site",
      text:
        input.mode === "notice"
          ? `${input.name} sent an inquiry. Open Settings in the editor to read it.`
          : `${input.name}\n${input.email}\n\n${input.message || "(no message)"}`,
      attachments: input.mode === "notice" ? [] : attachments,
    });

    const accepted = addressList(result.accepted);
    const rejected = addressList(result.rejected);
    const messageId = typeof result.messageId === "string" ? result.messageId : "";
    const ok = mailLooksSent({ accepted, rejected, messageId }, studio);
    console.log("inquiry email", { accepted, rejected, messageId });
    return {
      ok,
      error: ok ? "" : "The email was not accepted.",
      accepted,
      rejected,
      messageId,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The email could not be sent.";
    console.log("inquiry email failed", message.replace(/pass(word)?[^ ]*/gi, "password"));
    return { ok: false, error: "The email could not be sent.", accepted: [], rejected: [], messageId: "" };
  }
}
