/** Reads .env into process.env for scripts run from the project folder. Values already set stay as they are. */
import { existsSync, readFileSync } from "node:fs";

if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const cut = line.indexOf("=");
    if (cut < 1 || line.startsWith("#")) continue;
    const key = line.slice(0, cut).trim();
    const value = line.slice(cut + 1).trim();
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}
