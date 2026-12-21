import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Opens the home editor, hovers a picture, and checks the icon menu. */

const base = process.env.SITE_URL ?? "http://localhost:3000";
const password = process.env.EDITOR_PASSWORD ?? "";
const chromePath = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9223;

if (!password) {
  console.error("Set EDITOR_PASSWORD before running the hover menu test.");
  process.exit(1);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class Cdp {
  constructor(url) {
    this.url = url;
    this.next = 0;
    this.pending = new Map();
    this.listeners = [];
  }

  async connect() {
    this.socket = new WebSocket(this.url);
    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result ?? {});
      } else {
        for (const listener of this.listeners) listener(message);
      }
    });
    await new Promise((resolve, reject) => {
      this.socket.addEventListener("open", resolve);
      this.socket.addEventListener("error", reject);
    });
  }

  send(method, params = {}) {
    const id = ++this.next;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  on(listener) {
    this.listeners.push(listener);
  }

  close() {
    this.socket.close();
  }
}

async function waitFor(check, label, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = await check();
    if (value) return value;
    await sleep(150);
  }
  throw new Error(label);
}

const profile = mkdtempSync(join(tmpdir(), "dhiogo-hover-"));
const chrome = spawn(
  chromePath,
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--headless=new",
    "--window-size=1440,900",
    "about:blank",
  ],
  { stdio: "ignore" },
);

let cdp;
try {
  const version = await waitFor(async () => {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      return response.ok ? response.json() : null;
    } catch {
      return null;
    }
  }, "Chrome did not start.");

  cdp = new Cdp(version.webSocketDebuggerUrl);
  await cdp.connect();
  const created = await cdp.send("Target.createTarget", { url: "about:blank" });
  const attached = await cdp.send("Target.attachToTarget", { targetId: created.targetId, flatten: true });
  const sessionId = attached.sessionId;
  const send = (method, params = {}) => {
    const id = ++cdp.next;
    cdp.socket.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolve, reject) => {
      cdp.pending.set(id, { resolve, reject });
    });
  };

  cdp.on((message) => {
    if (message.method === "Page.javascriptDialogOpening") {
      void send("Page.handleJavaScriptDialog", { accept: false });
    }
    if (message.method === "Page.fileChooserOpened") {
      void send("Page.handleFileChooser", { action: "cancel" }).catch(() => undefined);
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `${base}/edit` });
  await waitFor(async () => {
    const result = await send("Runtime.evaluate", { expression: "document.readyState", returnByValue: true });
    return result.result?.value === "complete";
  }, "The editor page did not load.", 30000);

  await send("Runtime.evaluate", {
    expression: `fetch("/api/edit-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: ${JSON.stringify(password)} }) }).then(r => r.ok)`,
    awaitPromise: true,
    returnByValue: true,
  });
  await send("Page.navigate", { url: `${base}/edit` });
  await waitFor(async () => {
    const result = await send("Runtime.evaluate", {
      expression: "Boolean(document.body && document.body.innerText.includes('Pages') && document.querySelector('.flex-carousel canvas'))",
      returnByValue: true,
    });
    return result.result?.value === true;
  }, "The home editor carousel did not appear.", 25000).catch(async (error) => {
    const dump = await send("Runtime.evaluate", {
      expression: "({ url: location.href, w: innerWidth, text: document.body ? document.body.innerText.slice(0, 240) : null, canvas: Boolean(document.querySelector('.flex-carousel canvas')), login: Boolean(document.querySelector('input[name=\"password\"]')) })",
      returnByValue: true,
    });
    throw new Error(`${error.message} ${JSON.stringify(dump.result?.value ?? dump.exceptionDetails?.text)}`);
  });
  await waitFor(async () => {
    const result = await send("Runtime.evaluate", {
      expression: "Boolean(document.querySelector('.flex-carousel__live') || document.querySelector('.flex-carousel__caption'))",
      returnByValue: true,
    });
    return result.result?.value === true;
  }, "The home editor carousel pictures did not appear.", 20000);
  await sleep(4000);

  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? "Page script failed.");
    }
    return result.result?.value;
  }

  async function mouseMove(x, y) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  }

  async function mouseClick(x, y) {
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  }

  async function menuState() {
    return evaluate(`(() => {
      const labels = ["Add a picture", "Delete this picture", "Crop this picture"];
      const buttons = labels.map((label) => {
        const button = document.querySelector('button[aria-label="' + label + '"]');
        if (!button) return null;
        const box = button.getBoundingClientRect();
        return { label, x: box.left + box.width / 2, y: box.top + box.height / 2 };
      });
      return { open: buttons.every(Boolean), buttons };
    })()`);
  }

  async function hoverPicture() {
    await waitFor(async () => {
      const result = await send("Runtime.evaluate", {
        expression: "Boolean(document.querySelector('.flex-carousel canvas'))",
        returnByValue: true,
      });
      return result.result?.value === true;
    }, "The carousel canvas left the page.", 15000).catch(async (error) => {
      const dump = await send("Runtime.evaluate", {
        expression: "({ url: location.href, text: document.body ? document.body.innerText.slice(0, 240) : null, canvas: document.getElementsByTagName('canvas').length })",
        returnByValue: true,
      });
      throw new Error(`${error.message} ${JSON.stringify(dump.result?.value ?? dump.exceptionDetails?.text)}`);
    });
    const point = await evaluate(`(() => {
      const carousel = document.querySelector(".flex-carousel");
      const box = carousel.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height * 0.62 };
    })()`);
    let state = { open: false, buttons: [] };
    for (let attempt = 0; attempt < 12 && !state.open; attempt += 1) {
      await mouseMove(point.x + (attempt % 3) * 8, point.y + (attempt % 2) * 8);
      await sleep(250);
      state = await menuState();
    }
    if (!state.open) {
      const debug = await evaluate(`(() => ({
        url: location.href,
        title: document.title,
        login: Boolean(document.querySelector('input[name="password"]')),
        live: document.querySelector(".flex-carousel__live")?.textContent || null,
        carousel: (() => { const box = document.querySelector(".flex-carousel")?.getBoundingClientRect(); return box ? { x: box.x, y: box.y, w: box.width, h: box.height } : null; })(),
      }))()`);
      throw new Error(`Hovering a picture did not open the icon menu. ${JSON.stringify({ debug, point })}`);
    }
    return { point, state };
  }

  async function moveSlowly(from, to) {
    const steps = 12;
    for (let index = 1; index <= steps; index += 1) {
      const x = from.x + (to.x - from.x) * (index / steps);
      const y = from.y + (to.y - from.y) * (index / steps);
      await mouseMove(x, y);
      await sleep(70);
    }
  }

  const labels = ["Add a picture", "Delete this picture", "Crop this picture"];
  for (const label of labels) {
    const hovered = await hoverPicture();
    const target = hovered.state.buttons.find((button) => button.label === label);
    await moveSlowly(hovered.point, target);
    await sleep(2000);
    const afterWait = await menuState();
    if (!afterWait.open) throw new Error(`The menu closed while the pointer stayed on ${label}.`);
    const current = afterWait.buttons.find((button) => button.label === label);
    await evaluate("window.confirm = () => false");
    await mouseClick(current.x, current.y);
    await sleep(400);
    if (label === "Crop this picture") {
      await evaluate(`document.querySelector('button[aria-label="Close"]')?.click()`);
      await sleep(200);
    }
    console.log("held and clicked", label);
  }

  const hovered = await hoverPicture();
  await mouseMove(hovered.point.x, 20);
  await sleep(600);
  const closed = await menuState();
  if (closed.open) throw new Error("The menu stayed open after the pointer left the picture and the menu.");
  console.log("menu closed after leaving");

  const again = await hoverPicture();
  const add = again.state.buttons[0];
  await moveSlowly(again.point, add);
  await evaluate(`document.querySelector('button[aria-label="Add a picture"]')?.focus()`);
  await sleep(2000);
  const focused = await menuState();
  if (!focused.open) throw new Error("The menu closed while a menu button had keyboard focus.");
  console.log("menu stayed open with keyboard focus");

  await send("Emulation.setTouchEmulationEnabled", { enabled: true });
  const tap = await evaluate(`(() => {
    const carousel = document.querySelector(".flex-carousel");
    const box = carousel.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height * 0.62 };
  })()`);
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: tap.x, y: tap.y }] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(500);
  const afterTap = await evaluate(`(() => ({
    menu: Boolean(document.querySelector('button[aria-label="Add a picture"]')),
    selected: Boolean(document.querySelector('button[aria-label="Close"]')),
  }))()`);
  if (!afterTap.menu && !afterTap.selected) throw new Error("A touch tap did not open the hover menu or the picture tools.");
  console.log("touch tap opened", afterTap.menu ? "the hover menu" : "the picture tools");

  console.log("hover menu checks passed");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  cdp?.close();
  chrome.kill();
}
