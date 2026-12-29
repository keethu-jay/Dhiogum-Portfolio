/**
 * Runs every test and prints one line for each: PASS, FAIL, or SKIP.
 * The site tests start the built site themselves, so run npm run build first.
 */
import { spawnSync } from "node:child_process";

const strip = "--experimental-strip-types";
const tests = [
  ["contrast", "test-contrast.mjs"],
  ["mail-rules", "test-mail-rules.mjs", strip],
  ["email", "test-email.mjs", strip],
  ["empty-catalog", "test-empty-catalog.mjs"],
  ["order", "test-order.mjs", strip],
  ["e2e", "test-e2e.mjs"],
  ["thesis-grid", "test-thesis-grid.mjs"],
  ["hover-menu", "test-hover-menu.mjs"],
  ["placeholders", "test-placeholders.mjs"],
  ["live-edits", "test-live-edits.mjs"],
  ["page-menu", "test-page-menu.mjs"],
];

const counts = { PASS: 0, FAIL: 0, SKIP: 0 };

for (const [name, file, ...flags] of tests) {
  const result = spawnSync(process.execPath, ["--no-warnings", ...flags, `scripts/tests/${file}`], { encoding: "utf8", timeout: 180_000 });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  const skipped = output.split(/\r?\n/).find((line) => line.startsWith("SKIP: "));
  const status = result.status !== 0 ? "FAIL" : skipped ? "SKIP" : "PASS";
  counts[status] += 1;
  console.log(`${status}  ${name}${status === "SKIP" ? `  (${skipped.slice(6)})` : ""}`);
  if (status === "FAIL") console.log(output || String(result.error ?? "No output."));
}

console.log(`\n${counts.PASS} passed, ${counts.FAIL} failed, ${counts.SKIP} skipped`);
if (counts.FAIL > 0) process.exitCode = 1;
