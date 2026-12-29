/**
 * Builds Dhiogum-Vercel-Upload next to the project folder, holding only what Vercel needs.
 * Each run deletes and rebuilds that folder, then checks what it made.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(project, "..", "Dhiogum-Vercel-Upload");

const folders = ["app", "backend", "frontend", "public"];
const files = ["package.json", "package-lock.json", "next.config.ts", "tsconfig.json", "eslint.config.mjs", "proxy.ts", "vercel.json", ".env.example", "README.md"];
const largestFile = 5 * 1024 * 1024;

function allowed(name, size) {
  if (["node_modules", ".next", ".git", "scripts", "tsconfig.tsbuildinfo", "next-env.d.ts", ".DS_Store", "desktop.ini"].includes(name)) return false;
  if (name.startsWith(".env") && name !== ".env.example") return false;
  if (name.toLowerCase().endsWith(".md") && name !== "README.md") return false;
  if (name.toLowerCase().endsWith(".zip")) return false;
  return size <= largestFile;
}

const skipped = [];

function copy(from, to) {
  const info = statSync(from);
  if (!allowed(from.split(/[\\/]/).pop(), info.isDirectory() ? 0 : info.size)) {
    skipped.push(relative(project, from));
    return;
  }
  if (info.isDirectory()) {
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) copy(join(from, name), join(to, name));
    return;
  }
  copyFileSync(from, to);
}

function listFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(join(folder, entry.name)) : [join(folder, entry.name)],
  );
}

rmSync(output, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
mkdirSync(output);
for (const name of [...folders, ...files]) {
  const from = join(project, name);
  if (!existsSync(from)) {
    console.error(`Missing from the project: ${name}`);
    process.exit(1);
  }
  copy(from, join(output, name));
}

const problems = [];
const read = (name) => readFileSync(join(output, name), "utf8");
const need = (path, reason) => {
  if (!existsSync(join(output, path))) problems.push(`${reason} needs ${path}`);
};

// Addresses the daily call and the proxy point at.
for (const cron of JSON.parse(read("vercel.json")).crons ?? []) need(`app${cron.path}/route.ts`, "vercel.json");
for (const [, address] of read("proxy.ts").matchAll(/["'`]\/(puck|settings|api)\b/g)) need(`app/${address}`, "proxy.ts");

// Local files imported by the two config files, and the packages that load other files.
for (const config of ["next.config.ts", "proxy.ts"]) {
  for (const [, target] of read(config).matchAll(/from\s+["'](@\/[^"']+|\.{1,2}\/[^"']+)["']/g)) {
    const base = target.replace(/^@\//, "");
    if (![base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`].some((path) => existsSync(join(output, path)))) {
      problems.push(`${config} needs ${base}`);
    }
  }
}
const manifest = JSON.parse(read("package.json"));
for (const [, loaders] of read("next.config.ts").matchAll(/loaders:\s*\[([^\]]*)\]/g)) {
  for (const [, loader] of loaders.matchAll(/["']([^"']+)["']/g)) {
    if (!manifest.dependencies?.[loader] && !manifest.devDependencies?.[loader]) problems.push(`next.config.ts needs the ${loader} package`);
  }
}

const copied = listFiles(output);
for (const path of copied) {
  const name = path.split(/[\\/]/).pop();
  if (name.includes(".env") && name !== ".env.example") problems.push(`Settings file copied: ${relative(output, path)}`);
}

const bytes = copied.reduce((total, path) => total + statSync(path).size, 0);
console.log(`${output}`);
console.log(`${copied.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
if (skipped.length) console.log(`Left out: ${skipped.join(", ")}`);
if (bytes > 20 * 1024 * 1024) problems.push("The folder is much larger than the expected 15 MB. Check public/ for large files.");

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Checks passed.");
