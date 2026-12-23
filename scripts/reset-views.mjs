import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";

/** Zeroes unique-browser visit counts. --dry-run prints the rows and changes nothing. */

for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const cut = line.indexOf("=");
  if (cut < 1 || line.startsWith("#")) continue;
  const key = line.slice(0, cut).trim();
  const value = line.slice(cut + 1).trim();
  if (key && process.env[key] === undefined) process.env[key] = value;
}

const dryRun = process.argv.includes("--dry-run");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const secret = process.env.SUPABASE_SECRET_KEY?.trim();

if (!url || !secret) {
  console.error("Add the Supabase URL and secret key to .env.");
  process.exitCode = 1;
} else {
  await run(url, secret);
}

async function run(url, secret) {
  const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const listed = await supabase.from("visit_counts").select("key, count").order("key");
  if (listed.error) {
    console.error(listed.error.message);
    process.exitCode = 1;
    return;
  }

  const rows = listed.data ?? [];
  if (rows.length === 0) {
    console.log("Visit counts are already empty.");
    return;
  }

  for (const row of rows) {
    console.log(`${row.key}: ${row.count}`);
  }

  if (dryRun) {
    console.log(`Dry run: ${rows.length} visit count row${rows.length === 1 ? "" : "s"} would be zeroed.`);
    return;
  }

  const answer = await new Promise((resolve) => {
    const input = createInterface({ input: process.stdin, output: process.stdout });
    input.question("Zero all visit counts? Type yes to continue: ", (value) => {
      input.close();
      resolve(value);
    });
  });

  if (String(answer).trim().toLowerCase() !== "yes") {
    console.log("Visit counts were not changed.");
    process.exitCode = 1;
    return;
  }

  const cleared = await supabase.from("visit_counts").delete().neq("key", "");
  if (cleared.error) {
    console.error(cleared.error.message);
    process.exitCode = 1;
    return;
  }

  console.log("Visit counts are zero.");
}
