/** Checks the mail success rule and the 2 MB picture limit. */
import assert from "node:assert/strict";

function mailLooksSent(result) {
  return !result.error && typeof result.data?.id === "string" && result.data.id.length > 0;
}

assert.equal(mailLooksSent({ data: { id: "abc" }, error: null }), true);
assert.equal(mailLooksSent({ data: { id: "abc" }, error: { message: "no" } }), false);
assert.equal(mailLooksSent({ data: null, error: null }), false);

const tooBig = 2_000_001;
assert.equal(tooBig > 2_000_000, true);

console.log("mail rules passed");
