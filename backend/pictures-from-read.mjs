/** Turns a table read into the picture list. Missing or failed reads stay empty. */
export function picturesFromRead(rows) {
  return Array.isArray(rows) ? rows : [];
}
