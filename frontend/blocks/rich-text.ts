/** Inline words: bold, italic, underline, links, a pixel font size, and a hex color. */

const linkPattern = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** A link the site will follow. Empty means the address is not allowed. */
export function safeHref(href: string) {
  const value = href.trim();
  if (
    value.startsWith("/") ||
    /^(https?:\/\/|mailto:|tel:)/i.test(value)
  ) {
    return value;
  }

  return "";
}

type Mark = "strong" | "em" | "u" | "a" | "span";

/** Keeps only the marks the page knows how to draw. */
export function sanitizeInline(input: string) {
  const out: string[] = [];
  const stack: Mark[] = [];
  let index = 0;

  const open = (tag: Mark, extra?: string) => {
    if (tag === "a") {
      if (!extra) return;
      out.push(`<a href="${escapeHtml(extra)}">`);
    } else if (tag === "span") {
      if (!extra) return;
      out.push(`<span style="${extra}">`);
    } else {
      out.push(`<${tag}>`);
    }
    stack.push(tag);
  };

  const close = (tag: Mark) => {
    const fromEnd = [...stack].reverse().findIndex((item) => item === tag);
    if (fromEnd < 0) return;
    const from = stack.length - 1 - fromEnd;
    while (stack.length > from) {
      const item = stack.pop();
      if (item) out.push(`</${item}>`);
    }
  };

  while (index < input.length) {
    const start = input.indexOf("<", index);
    if (start < 0) {
      out.push(escapeHtml(input.slice(index)));
      break;
    }

    out.push(escapeHtml(input.slice(index, start)));
    const end = input.indexOf(">", start);
    if (end < 0) {
      out.push(escapeHtml(input.slice(start)));
      break;
    }

    const raw = input.slice(start + 1, end).trim();
    index = end + 1;
    const closing = raw.startsWith("/");
    const body = (closing ? raw.slice(1) : raw).trim();
    const name = body.split(/\s+/)[0]?.toLowerCase().replace(/\/$/, "") ?? "";
    const tag = name === "b" ? "strong" : name === "i" ? "em" : name;

    if (tag === "br" && !closing) {
      out.push("<br>");
      continue;
    }

    if (name === "span" && !closing) {
      const size = body.match(/font-size\s*:\s*(\d{1,3})px/i);
      const color = body.match(/(?:^|;)\s*color\s*:\s*(#[0-9a-fA-F]{6})/i);
      const px = size ? Number(size[1]) : 0;
      const parts: string[] = [];
      if (px >= 12 && px <= 160) parts.push(`font-size:${px}px`);
      if (color?.[1]) parts.push(`color:${color[1].toLowerCase()}`);
      if (parts.length > 0) open("span", parts.join(";"));
      continue;
    }

    if (tag !== "strong" && tag !== "em" && tag !== "u" && tag !== "a" && tag !== "span") {
      continue;
    }

    if (closing) {
      close(tag);
      continue;
    }

    if (tag === "a") {
      const hrefMatch = body.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      open("a", safeHref(hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? ""));
      continue;
    }

    open(tag);
  }

  while (stack.length > 0) {
    const item = stack.pop();
    if (item) out.push(`</${item}>`);
  }

  return out.join("");
}

/** Turns stored text into the inline HTML the page draws. */
export function plainToInline(text: string) {
  if (/<\/?(strong|em|u|a|b|i|br|span)\b/i.test(text)) {
    return sanitizeInline(text);
  }

  let out = "";
  let last = 0;

  for (const match of text.matchAll(linkPattern)) {
    const at = match.index ?? 0;
    out += escapeHtml(text.slice(last, at));
    const href = safeHref(match[2] ?? "");
    out += href ? `<a href="${escapeHtml(href)}">${escapeHtml(match[1] ?? "")}</a>` : escapeHtml(match[0]);
    last = at + match[0].length;
  }

  out += escapeHtml(text.slice(last));
  return out.replace(/\n/g, "<br>");
}

export function paragraphList(body: string, keepEmpty: boolean) {
  const parts = body.split(/\n\s*\n/).map((part) => part.trim());
  if (keepEmpty) {
    return parts.length > 0 ? parts : [""];
  }

  return parts.filter((part) => part.length > 0);
}
