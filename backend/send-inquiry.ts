import { Resend } from "resend";

const emailNotSetup = "Email is not set up yet.";

/**
 * Emails one inquiry through Resend.
 * The visitor is Reply-To. The API key is never logged.
 */

export type MailResult = {
  ok: boolean;
  error: string;
  id: string;
};

export type ResendLike = {
  emails: {
    send: (payload: {
      from: string;
      to: string;
      replyTo: string;
      subject: string;
      text: string;
      attachments?: { filename: string; content: Buffer }[];
    }) => Promise<{ data?: { id?: string } | null; error?: { message?: string } | null }>;
  };
};

export function mailLooksSent(result: { data?: { id?: string } | null; error?: { message?: string } | null }) {
  return !result.error && typeof result.data?.id === "string" && result.data.id.length > 0;
}

function fromAddress() {
  return process.env.INQUIRY_FROM_EMAIL?.trim() || "onboarding@resend.dev";
}

function toAddress() {
  return process.env.INQUIRY_TO_EMAIL?.trim() || "";
}

function client(): ResendLike | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  return new Resend(key);
}

export async function verifyMail() {
  if (!process.env.RESEND_API_KEY?.trim() || !toAddress()) {
    return { ok: false as const, error: emailNotSetup };
  }
  return { ok: true as const, error: "" };
}

export async function sendInquiryEmail(
  input: {
    name: string;
    email: string;
    message: string;
    files: File[];
    mode: "full" | "notice";
  },
  mailer: ResendLike | null = client(),
): Promise<MailResult> {
  const to = toAddress();
  if (!mailer || !to) {
    return { ok: false, error: emailNotSetup, id: "" };
  }

  const attachments = [];
  let total = 0;
  if (input.mode === "full") {
    for (const file of input.files) {
      if (file.size > 2_000_000) {
        return { ok: false, error: "Use up to 3 pictures, each smaller than 2 MB.", id: "" };
      }
      const content = Buffer.from(await file.arrayBuffer());
      total += content.length;
      attachments.push({ filename: file.name, content });
    }
  }

  if (total > 10_000_000) {
    return { ok: false, error: "The pictures are too large to email.", id: "" };
  }

  try {
    const result = await mailer.emails.send({
      from: fromAddress(),
      to,
      replyTo: input.email,
      subject: input.mode === "notice" ? "New inquiry in the portfolio editor" : "Inquiry from the portfolio site",
      text:
        input.mode === "notice"
          ? `${input.name} sent an inquiry. Open Settings in the editor to read it.`
          : `${input.name}\n${input.email}\n\n${input.message || "(no message)"}`,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    if (!mailLooksSent(result)) {
      const error = result.error?.message || "The email was not accepted.";
      console.log("inquiry email failed", error);
      return { ok: false, error, id: "" };
    }

    console.log("inquiry email", { id: result.data?.id });
    return { ok: true, error: "", id: result.data?.id ?? "" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The email could not be sent.";
    console.log("inquiry email failed", message.replace(/re_[A-Za-z0-9]+/g, "key"));
    return { ok: false, error: "The email could not be sent.", id: "" };
  }
}
