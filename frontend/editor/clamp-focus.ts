/** Keeps a crop focus inside the zoomed picture. */
export function clampFocus(value: number, zoom: number) {
  const edge = 0.5 / Math.max(zoom, 1);
  return Math.min(1 - edge, Math.max(edge, value));
}
