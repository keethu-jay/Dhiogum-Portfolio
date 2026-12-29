/** Shared setup for the tests that need a running site. */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";

function freePort() {
  return new Promise((resolve) => {
    const probe = createServer();
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/** Uses SITE_URL when it is set. Otherwise starts the built site and stops it when the test ends. */
export async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  if (!existsSync(".next/BUILD_ID")) {
    console.error("Run npm run build first, or set SITE_URL to a running site.");
    process.exit(1);
  }

  const port = await freePort();
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", String(port)], { stdio: "ignore" });
  server.unref();
  process.on("exit", () => server.kill());

  const base = `http://localhost:${port}`;
  for (let attempt = 0; attempt < 150; attempt += 1) {
    const ready = await fetch(`${base}/robots.txt`).then((response) => response.ok).catch(() => false);
    if (ready) return base;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  console.error("The site did not start.");
  process.exit(1);
}

export function skip(reason) {
  console.log(`SKIP: ${reason}`);
  process.exit(0);
}

/** For tests that change saved pictures, pages, or the menu. */
export function requireSpareProject() {
  if (process.env.ALLOW_TEST_WRITES !== "1") {
    skip("changes saved data. Point .env at a spare Supabase project, then set ALLOW_TEST_WRITES=1 and EDITOR_PASSWORD.");
  }
}

export function editorPassword() {
  return process.env.EDITOR_PASSWORD || skip("set EDITOR_PASSWORD to the editor password, then run it again.");
}

/** The editor sign-in cookie, or an empty string when the password was not accepted. */
export async function signIn(base, password) {
  const response = await fetch(`${base}/api/edit-login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const cookie = response.headers.getSetCookie?.().find((item) => item.startsWith("dhiogo_edit="))?.split(";")[0] ?? "";
  return response.ok ? cookie : "";
}
