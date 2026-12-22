/** Editor address for a public path. Home is /edit. */
export function editHref(path: string) {
  return path === "/" ? "/edit" : `${path}/edit`;
}
