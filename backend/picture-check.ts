const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

/** Server check for an uploaded picture. SVG is refused because it can carry script. */
export function pictureProblem(file: File, maxBytes: number) {
  if (!allowed.has(file.type)) {
    return "Choose a picture file.";
  }

  if (file.size > maxBytes) {
    return `Use a picture smaller than ${Math.round(maxBytes / 1_000_000)} MB.`;
  }

  return null;
}
