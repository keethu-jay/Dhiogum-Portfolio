import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Opens the page menu at several sizes and page counts, then restores the menu. */

const base = process.env.SITE_URL ?? "http://localhost:3000";
const password = process.env.EDITOR_PASSWORD ?? "ThanksKeethu!123";
const chromePath = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9224;
const extraLabels = ["Menu Test A", "Menu Test B", "Menu Test C", "Menu Test D", "Menu Test E", "Menu Test F", "Menu Test G"];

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

  send(method, params = {}, sessionId) {
    const id = ++this.next;
    this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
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

const profile = mkdtempSync(join(tmpdir(), "dhiogo-menu-"));
const chrome = spawn(
  chromePath,
  [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--headless=new", "--window-size=1440,900", "about:blank"],
  { stdio: "ignore" },
);

let cdp;
let send;
let cookie = "";

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? "Page script failed.");
  }
  return result.result?.value;
}

async function api(path, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  if (cookie) headers.cookie = cookie;
  const response = await fetch(`${base}${path}`, { ...options, headers });
  const setCookie = response.headers.getSetCookie?.() ?? [];
  for (const entry of setCookie) {
    const pair = entry.split(";")[0];
    if (pair.startsWith("dhiogo_edit=")) cookie = pair;
  }
  const body = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, body };
}

async function loadHome(width, height, mobile) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
  await send("Page.navigate", { url: `${base}/` });
  await waitFor(async () => {
    const ready = await evaluate("document.readyState === 'complete' && Boolean(document.querySelector('button[aria-controls=\"site-menu\"]'))");
    return ready;
  }, `Home did not load at ${width}x${height}.`, 25000);
}

async function openMenu() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const open = await evaluate(`document.getElementById("site-menu")?.dataset.open === "true"`);
    if (open) break;
    await evaluate(`document.querySelector('button[aria-controls="site-menu"]')?.click()`);
    await sleep(250);
  }
  await waitFor(async () => evaluate(`document.getElementById("site-menu")?.dataset.open === "true"`), "The menu did not open.").catch(async (error) => {
    const dump = await evaluate(`({ url: location.href, w: innerWidth, h: innerHeight, button: Boolean(document.querySelector('button[aria-controls="site-menu"]')), open: document.getElementById("site-menu")?.dataset.open, text: document.body.innerText.slice(0, 200) })`);
    throw new Error(`${error.message} ${JSON.stringify(dump)}`);
  });
  await sleep(320);
}

async function measure() {
  return evaluate(`(() => {
    const nav = document.getElementById("site-menu");
    const button = document.querySelector('button[aria-controls="site-menu"]');
    const items = [...nav.querySelectorAll(".site-menu-item, .site-menu-child")];
    const boxes = items.map((item) => {
      const box = item.getBoundingClientRect();
      return {
        text: item.textContent.trim(),
        top: box.top,
        height: box.height,
        left: box.left + parseFloat(getComputedStyle(item).paddingLeft || "0"),
        font: parseFloat(getComputedStyle(item).fontSize),
        child: item.classList.contains("site-menu-child"),
      };
    });
    const gaps = [];
    for (let index = 1; index < boxes.length; index += 1) {
      gaps.push(boxes[index].top - (boxes[index - 1].top + boxes[index - 1].height));
    }
    const list = nav.querySelector(".site-menu-list");
    const navBox = nav.getBoundingClientRect();
    const buttonBox = button.getBoundingClientRect();
    return {
      count: boxes.length,
      boxes,
      gaps,
      justify: getComputedStyle(list).justifyContent,
      overflow: list.scrollHeight > list.clientHeight + 1,
      navTop: navBox.top,
      buttonVisible: buttonBox.bottom > 0 && buttonBox.top < innerHeight && buttonBox.height > 0,
      gapVar: getComputedStyle(nav).getPropertyValue("--menu-gap").trim(),
    };
  })()`);
}

function assertLayout(label, data, { phone }) {
  if (data.count < 1) throw new Error(`${label}: the menu had no items.`);
  if (data.justify === "space-evenly" || data.justify === "space-between") {
    throw new Error(`${label}: the list is still spread across the panel.`);
  }
  if (!data.buttonVisible) throw new Error(`${label}: the Menu button was not visible.`);
  for (const box of data.boxes) {
    if (box.height < 43.5) throw new Error(`${label}: ${box.text} tap height was ${box.height}.`);
    if (box.font < 19.5) throw new Error(`${label}: ${box.text} text was ${box.font}px.`);
  }
  const parent = data.boxes.find((box) => box.text === "Portfolio");
  const child = data.boxes.find((box) => box.text === "Thesis");
  if (parent && child) {
    if (child.left < parent.left + 16) throw new Error(`${label}: Thesis was not indented under Portfolio.`);
    if (child.font >= parent.font) throw new Error(`${label}: Thesis was not smaller than Portfolio.`);
    const childIndex = data.boxes.indexOf(child);
    const parentGap = data.gaps[childIndex - 1];
    const nextGap = data.gaps[childIndex];
    if (nextGap != null && parentGap >= nextGap) {
      throw new Error(`${label}: Thesis was not closer to Portfolio than to the next item.`);
    }
  }
  const topGaps = data.gaps.filter((_, index) => !data.boxes[index + 1].child);
  if (phone && topGaps.length > 0) {
    const even = topGaps.every((gap) => Math.abs(gap - topGaps[0]) < 2);
    if (!even) throw new Error(`${label}: top-level gaps were uneven: ${topGaps.join(", ")}`);
    if (topGaps[0] < 12 || topGaps[0] > 36) {
      throw new Error(`${label}: top-level gap was ${topGaps[0]}px.`);
    }
  }
}

async function restoreMenu(original) {
  const current = await api("/api/menu");
  const extras = (current.body?.items ?? []).filter((item) => extraLabels.includes(item.label));
  for (const item of extras) {
    await api("/api/pages", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: item.path }),
    });
  }
  await api("/api/menu", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: original }),
  });
}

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
  send = (method, params = {}) => cdp.send(method, params, sessionId);

  await send("Page.enable");
  await send("Runtime.enable");

  const login = await api("/api/edit-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!login.ok) throw new Error("The editor login failed.");

  const loaded = await api("/api/menu");
  const original = loaded.body?.items;
  if (!Array.isArray(original) || original.length === 0) throw new Error("The menu could not be read.");

  try {
    const views = [
      { width: 390, height: 844, mobile: true, phone: true },
      { width: 360, height: 640, mobile: true, phone: true },
      { width: 1440, height: 900, mobile: false, phone: false },
    ];

    for (const view of views) {
      await loadHome(view.width, view.height, view.mobile);
      await openMenu();
      const current = await measure();
      assertLayout(`${view.width}x${view.height} current`, current, view);
      let focused = { inMenu: false, text: "", outline: "none", width: "0" };
      for (let step = 0; step < 8 && !focused.inMenu; step += 1) {
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", windowsVirtualKeyCode: 9 });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", windowsVirtualKeyCode: 9 });
        focused = await evaluate(`(() => {
          const el = document.activeElement;
          const cs = getComputedStyle(el);
          return { text: (el.textContent || "").trim(), outline: cs.outlineStyle, width: cs.outlineWidth, inMenu: Boolean(el.closest("#site-menu")) };
        })()`);
      }
      if (!focused.inMenu || focused.outline === "none" || parseFloat(focused.width) < 2) {
        throw new Error(`${view.width}x${view.height}: keyboard focus ring missing on ${focused.text}.`);
      }
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", windowsVirtualKeyCode: 27 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", windowsVirtualKeyCode: 27 });
      await waitFor(async () => evaluate(`document.getElementById("site-menu")?.dataset.open === "false"`), "Escape did not close the menu.");
      console.log("current menu", view.width, current.count, current.gaps.map((gap) => Math.round(gap)).join(","));
    }

    const three = original.map((item) =>
      item.path === "/about" || item.path === "/inquiries" ? { ...item, visible: false } : item,
    );
    const hidden = await api("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: three }),
    });
    if (!hidden.ok) throw new Error("Could not hide pages for the 3-page check.");

    for (const view of views) {
      await loadHome(view.width, view.height, view.mobile);
      await openMenu();
      const data = await measure();
      if (data.count !== 3) throw new Error(`Expected 3 menu items, saw ${data.count}.`);
      assertLayout(`${view.width}x${view.height} three`, data, view);
      console.log("three pages", view.width, data.gaps.map((gap) => Math.round(gap)).join(","));
    }

    await restoreMenu(original);

    for (const label of extraLabels.slice(0, 1)) {
      const added = await api("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label }),
      });
      if (!added.ok) throw new Error(`Could not add ${label}.`);
    }

    for (const view of views) {
      await loadHome(view.width, view.height, view.mobile);
      await openMenu();
      const data = await measure();
      if (data.count !== 6) throw new Error(`Expected 6 menu items, saw ${data.count}.`);
      assertLayout(`${view.width}x${view.height} six`, data, view);
      console.log("six pages", view.width, data.gaps.map((gap) => Math.round(gap)).join(","));
    }

    for (const label of extraLabels.slice(1)) {
      const added = await api("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label }),
      });
      if (!added.ok) throw new Error(`Could not add ${label}.`);
    }

    for (const view of views) {
      await loadHome(view.width, view.height, view.mobile);
      await openMenu();
      const data = await measure();
      if (data.count !== 12) throw new Error(`Expected 12 menu items, saw ${data.count}.`);
      assertLayout(`${view.width}x${view.height} twelve`, data, view);
      if (view.height <= 640 && !data.overflow && data.boxes.at(-1).top + data.boxes.at(-1).height > view.height) {
        throw new Error(`${view.width}x${view.height}: 12 pages overflowed without scrolling.`);
      }
      console.log("twelve pages", view.width, "scroll", data.overflow, data.gaps.map((gap) => Math.round(gap)).join(","));
    }

    console.log("page menu checks passed");
  } finally {
    await restoreMenu(original);
    const after = await api("/api/menu");
    const labels = (after.body?.items ?? []).map((item) => item.label).join(",");
    const originalLabels = original.map((item) => item.label).join(",");
    if (labels !== originalLabels) {
      throw new Error(`The menu was not restored. Now: ${labels}`);
    }
    const hiddenLeft = (after.body?.items ?? []).some((item) => item.visible === false && original.find((row) => row.path === item.path)?.visible !== false);
    if (hiddenLeft) throw new Error("A hidden page was left hidden.");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  cdp?.close();
  chrome.kill();
}
