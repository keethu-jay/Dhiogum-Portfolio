import { readFileSync } from "node:fs";
import { sendInquiryEmail } from "../backend/send-inquiry.ts";

/** Mocked Resend checks. --live sends one real message to INQUIRY_TO_EMAIL. */

for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const cut = line.indexOf("=");
  if (cut < 1 || line.startsWith("#")) continue;
  const key = line.slice(0, cut).trim();
  const value = line.slice(cut + 1).trim();
  if (key && process.env[key] === undefined) process.env[key] = value;
}

const live = process.argv.includes("--live");
const sample = {
  name: "Test",
  email: "visitor@example.com",
  message: "Test inquiry from the portfolio site.",
  files: [],
  mode: "full",
};

function fakeMailer(handler) {
  return { emails: { send: handler } };
}

if (!live) {
  const success = await sendInquiryEmail(sample, fakeMailer(async () => ({ data: { id: "msg_1" }, error: null })));
  if (!success.ok || success.id !== "msg_1") {
    console.error("A successful send was not accepted.");
    process.exit(1);
  }
  console.log("success accepted");

  const failed = await sendInquiryEmail(sample, fakeMailer(async () => ({ data: null, error: { message: "rejected" } })));
  if (failed.ok) {
    console.error("An error result was treated as sent.");
    process.exit(1);
  }
  console.log("error not treated as sent");

  const missing = await sendInquiryEmail(sample, null);
  if (missing.ok || missing.error !== "Email is not set up yet.") {
    console.error("A missing key was not reported.");
    process.exit(1);
  }
  console.log("missing key reported");

  const rejected = await sendInquiryEmail(sample, fakeMailer(async () => ({ data: null, error: { message: "Invalid recipient" } })));
  if (rejected.ok) {
    console.error("A rejected recipient was treated as sent.");
    process.exit(1);
  }
  console.log("rejected recipient not treated as sent");

  const big = new File([new Uint8Array(2_000_001)], "big.jpg", { type: "image/jpeg" });
  const tooBig = await sendInquiryEmail({ ...sample, files: [big] }, fakeMailer(async () => ({ data: { id: "msg_2" }, error: null })));
  if (tooBig.ok) {
    console.error("A picture over 2 MB was accepted.");
    process.exit(1);
  }
  console.log("picture over the limit is blocked");
} else {
  const liveResult = await sendInquiryEmail(sample);
  if (!liveResult.ok || !liveResult.id) {
    console.error(liveResult.error || "The live email was not accepted.");
    process.exit(1);
  }
  console.log("live email accepted", liveResult.id);
}

console.log("email tests passed");
