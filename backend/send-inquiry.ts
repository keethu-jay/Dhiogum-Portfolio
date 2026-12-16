/**
 * Emails one inquiry to the studio address.
 * FormSubmit delivers the message. The first message also asks that inbox to confirm the address.
 */

const studio = "dhiogoceramics@gmail.com";

export async function sendInquiryEmail(input: {
  name: string;
  email: string;
  message: string;
  files: File[];
  mode: "full" | "notice";
}) {
  const body = new FormData();
  body.set("name", input.name);
  body.set("email", input.email);
  body.set("_replyto", input.email);
  body.set("_template", "table");

  if (input.mode === "notice") {
    body.set("_subject", "New inquiry in the portfolio editor");
    body.set("message", `${input.name} sent an inquiry. Open Settings in the editor to read it.`);
  } else {
    body.set("_subject", "Inquiry from the portfolio site");
    body.set("message", input.message || "(no message)");
    for (const file of input.files) {
      body.append("attachment", file, file.name);
    }
  }

  const response = await fetch(`https://formsubmit.co/ajax/${studio}`, {
    method: "POST",
    headers: { Accept: "application/json" },
    body,
    signal: AbortSignal.timeout(12000),
  }).catch(() => null);

  if (!response) {
    return { ok: false as const, error: "The email could not be sent." };
  }

  const payload = (await response.json().catch(() => null)) as { success?: string; message?: string } | null;
  if (!response.ok || payload?.success !== "true") {
    return { ok: false as const, error: "The email could not be sent." };
  }

  return { ok: true as const };
}
