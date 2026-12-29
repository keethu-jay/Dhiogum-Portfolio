/** Checks the rule for when an inquiry email counts as sent. */
import assert from "node:assert/strict";
import { mailLooksSent } from "../../backend/send-inquiry.ts";

assert.equal(mailLooksSent({ data: { id: "abc" }, error: null }), true);
assert.equal(mailLooksSent({ data: { id: "abc" }, error: { message: "no" } }), false);
assert.equal(mailLooksSent({ data: null, error: null }), false);

console.log("mail rules passed");
