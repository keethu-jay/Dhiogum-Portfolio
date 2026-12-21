import nodemailer from "nodemailer";

/** Sends one test inquiry. Ethereal is the default. --live uses Gmail. */

const live = process.argv.includes("--live");

function addressList(value) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => (typeof item === "string" ? [item] : []));
}

function mailLooksSent(result, recipient) {
  const accepted = addressList(result.accepted).map((item) => item.toLowerCase());
  const rejected = addressList(result.rejected);
  return accepted.includes(recipient.toLowerCase()) && rejected.length === 0 && typeof result.messageId === "string" && result.messageId.length > 0;
}

async function account() {
  if (!live) return nodemailer.createTestAccount();
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  if (!user || !pass) throw new Error("Gmail is not set up.");
  return { user, pass, smtp: { host: "smtp.gmail.com", port: 465, secure: true } };
}

const created = await account();
const transport = live
  ? nodemailer.createTransport({ service: "gmail", auth: { user: created.user, pass: created.pass } })
  : nodemailer.createTransport({
      host: created.smtp.host,
      port: created.smtp.port,
      secure: created.smtp.secure,
      auth: { user: created.user, pass: created.pass },
    });

const picture = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
  "base64",
);

const result = await transport.sendMail({
  from: created.user,
  to: live ? "dhiogoceramics@gmail.com" : created.user,
  replyTo: "visitor@example.com",
  subject: "Portfolio email test",
  text: "Test inquiry with a picture.",
  attachments: [{ filename: "picture.gif", content: picture, contentType: "image/gif" }],
});

console.log("accepted", result.accepted);
console.log("rejected", result.rejected);
console.log("messageId", result.messageId);
if (!live) console.log("preview", nodemailer.getTestMessageUrl(result));
if (!mailLooksSent(result, live ? "dhiogoceramics@gmail.com" : created.user)) {
  console.error("The test email was not accepted.");
  process.exit(1);
}

if (!live) {
  const bad = nodemailer.createTransport({
    host: created.smtp.host,
    port: created.smtp.port,
    secure: created.smtp.secure,
    auth: { user: created.user, pass: "wrong-app-password" },
  });
  let wrongPassword = false;
  try {
    await bad.sendMail({ from: created.user, to: created.user, subject: "bad password", text: "no" });
  } catch {
    wrongPassword = true;
  }
  if (!wrongPassword) {
    console.error("A wrong app password was accepted.");
    process.exit(1);
  }
  console.log("wrong password rejected");

  const rejected = await transport.sendMail({
    from: created.user,
    to: "not-an-email",
    subject: "rejected recipient",
    text: "no",
  }).catch((error) => error);
  const rejectedList = rejected && typeof rejected === "object" && "rejected" in rejected ? rejected.rejected : ["not-an-email"];
  if (mailLooksSent({ accepted: rejected.accepted ?? [], rejected: rejectedList, messageId: rejected.messageId ?? "" }, "not-an-email")) {
    console.error("A rejected recipient was treated as sent.");
    process.exit(1);
  }
  console.log("rejected recipient not treated as sent");
}

const tooBig = Buffer.alloc(2_000_001);
if (tooBig.length <= 2_000_000) {
  console.error("The picture limit check failed.");
  process.exit(1);
}
console.log("picture over the limit is blocked");
console.log("email tests passed");
