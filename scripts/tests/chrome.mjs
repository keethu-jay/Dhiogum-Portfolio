/** A headless Chrome tab for the tests that click through the site. Set CHROME_PATH if Chrome is elsewhere. */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chromePath = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitFor(check, label, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = await check();
    if (value) return value;
    await sleep(150);
  }
  throw new Error(label);
}

/** Returns send() for the tab, on() for its events, and close(). */
export async function openChrome(port, profilePrefix) {
  const profile = mkdtempSync(join(tmpdir(), profilePrefix));
  const chrome = spawn(
    chromePath,
    [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--headless=new", "--window-size=1440,900", "about:blank"],
    { stdio: "ignore" },
  );
  process.on("exit", () => chrome.kill());

  const version = await waitFor(async () => {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      return response.ok ? response.json() : null;
    } catch {
      return null;
    }
  }, "Chrome did not start.");

  const socket = new WebSocket(version.webSocketDebuggerUrl);
  const pending = new Map();
  const listeners = [];
  let next = 0;

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result ?? {});
    } else {
      for (const listener of listeners) listener(message);
    }
  });
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve);
    socket.addEventListener("error", reject);
  });

  function request(method, params = {}, sessionId) {
    const id = ++next;
    socket.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
    });
  }

  const created = await request("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await request("Target.attachToTarget", { targetId: created.targetId, flatten: true });

  return {
    send: (method, params) => request(method, params, sessionId),
    on: (listener) => listeners.push(listener),
    close: () => {
      socket.close();
      chrome.kill();
    },
  };
}
