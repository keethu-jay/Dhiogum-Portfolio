import { readFileSync } from "node:fs";

/** Fails when a required color pair is under 4.5:1. Values come from app/globals.css. */

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

function token(name) {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!match) throw new Error(`Missing --${name} in app/globals.css`);
  return match[1];
}

function channel(value) {
  const next = value / 255;
  return next <= 0.04045 ? next / 12.92 : ((next + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = channel((n >> 16) & 255);
  const g = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const left = luminance(a);
  const right = luminance(b);
  const lighter = Math.max(left, right);
  const darker = Math.min(left, right);
  return (lighter + 0.05) / (darker + 0.05);
}

const background = token("background");
const foreground = token("foreground");
const muted = token("muted");
const line = token("line");
const accent = token("accent");
const accentForeground = token("accent-foreground");
const panel = token("panel");
const hover = token("accent-hover");
const editorOk = token("editor-ok");
const editorDanger = token("editor-danger");
const white = token("white");

const pairs = [
  ["text on page", foreground, background],
  ["muted on page", muted, background],
  ["headings on page", line, background],
  ["text on panel", foreground, panel],
  ["links on panel", line, panel],
  ["button text", accentForeground, accent],
  ["button hover text", accentForeground, hover],
  ["editor ok text", white, editorOk],
  ["editor danger text", white, editorDanger],
];

let failed = false;
for (const [name, front, back] of pairs) {
  const ratio = contrast(front, back);
  console.log(name, ratio.toFixed(1));
  if (ratio < 4.5) {
    console.error(`${name} is under 4.5`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log("contrast passed");
