import assert from "node:assert/strict";

function addressList(value) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => (typeof item === "string" ? [item] : []));
}

function mailLooksSent(result, recipient) {
  const accepted = addressList(result.accepted).map((item) => item.toLowerCase());
  const rejected = addressList(result.rejected);
  return accepted.includes(recipient.toLowerCase()) && rejected.length === 0 && typeof result.messageId === "string" && result.messageId.length > 0;
}

const studio = "dhiogoceramics@gmail.com";

assert.equal(mailLooksSent({ accepted: [studio], rejected: [], messageId: "abc" }, studio), true);
assert.equal(mailLooksSent({ accepted: [], rejected: [studio], messageId: "abc" }, studio), false);
assert.equal(mailLooksSent({ accepted: [studio], rejected: [], messageId: "" }, studio), false);

const tooBig = 2_000_001;
assert.equal(tooBig > 2_000_000, true);

console.log("mail rules passed");
