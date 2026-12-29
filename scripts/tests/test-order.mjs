import assert from "node:assert/strict";
import { normalizeOrders, portfolioOrder } from "../../backend/artwork.ts";

/** Portfolio order includes thesis pictures and save-time numbering has no gaps or repeats. */

const works = [
  { id: "b", group: "portfolio", order: 2 },
  { id: "thesis", group: "thesis", order: 2 },
  { id: "a", group: "portfolio", order: 0 },
  { id: "c", group: "thesis" },
];

assert.deepEqual(
  portfolioOrder(works).map((item) => item.id),
  ["a", "b", "thesis", "c"],
);

const numbered = normalizeOrders(works);
assert.deepEqual(
  numbered.map((item) => item.order),
  [0, 1, 2, 3],
);
assert.equal(new Set(numbered.map((item) => item.order)).size, numbered.length);
assert.ok(numbered.some((item) => item.group === "thesis"));

console.log("catalog order is unique and includes thesis pictures");
