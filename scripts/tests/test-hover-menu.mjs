import { openChrome, sleep, waitFor } from "./chrome.mjs";
import { editorPassword, siteUrl } from "./site.mjs";

/** Opens the home editor, hovers a picture, and checks the icon menu. Nothing is saved. */

const password = editorPassword();
const base = await siteUrl();

let browser;
try {
  browser = await openChrome(9223, "dhiogo-hover-");
  const { send } = browser;

  browser.on((message) => {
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
  browser?.close();
}
