/** Tells the editor a save did not reach visitors, so it must not show Saved. */
export function noteSaveFailed() {
  window.dispatchEvent(new Event("editor-save-failed"));
}
