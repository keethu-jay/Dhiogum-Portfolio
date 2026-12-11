"use client";

/**
 * The six site colors. The button picks another readable pairing.
 * Off-white is the only light color. Orange is not used as body text
 * unless the background is near-black, where the contrast is strong enough.
 */

const offWhite = "#FAF7F2";
const orange = "#E67C14";
const rust = "#A8380F";
const brown = "#5C1F10";
const ink = "#150C0C";
const darkText = "#211D1B";

type Theme = {
  background: string;
  foreground: string;
  muted: string;
  accent: string;
  accentForeground: string;
  line: string;
};

const themes: Theme[] = [
  {
    background: "#000000",
    foreground: offWhite,
    muted: orange,
    accent: rust,
    accentForeground: offWhite,
    line: offWhite,
  },
  {
    background: ink,
    foreground: offWhite,
    muted: orange,
    accent: brown,
    accentForeground: offWhite,
    line: brown,
  },
  {
    background: brown,
    foreground: offWhite,
    muted: offWhite,
    accent: orange,
    accentForeground: ink,
    line: orange,
  },
  {
    background: ink,
    foreground: offWhite,
    muted: orange,
    accent: orange,
    accentForeground: ink,
    line: offWhite,
  },
  {
    background: darkText,
    foreground: offWhite,
    muted: orange,
    accent: orange,
    accentForeground: ink,
    line: offWhite,
  },
  {
    background: rust,
    foreground: offWhite,
    muted: offWhite,
    accent: offWhite,
    accentForeground: rust,
    line: offWhite,
  },
];

function applyTheme(theme: Theme) {
  const root = document.documentElement;

  root.style.setProperty("--background", theme.background);
  root.style.setProperty("--foreground", theme.foreground);
  root.style.setProperty("--muted", theme.muted);
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--accent-foreground", theme.accentForeground);
  root.style.setProperty("--line", theme.line);
  root.style.setProperty("--card", theme.background);
}

function shuffleColors() {
  const current = getComputedStyle(document.documentElement)
    .getPropertyValue("--background")
    .trim()
    .toUpperCase();
  const choices = themes.filter((theme) => theme.background.toUpperCase() !== current);
  const next = choices[Math.floor(Math.random() * choices.length)] ?? themes[0];

  applyTheme(next);
}

export function ColorShuffle() {
  return (
    <button
      type="button"
      onClick={shuffleColors}
      className="border-[3px] border-current px-4 py-2.5 text-lg font-bold"
    >
      Shuffle colors
    </button>
  );
}
