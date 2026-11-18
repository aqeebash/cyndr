/**
 * Tauri 2 injects `__TAURI_INTERNALS__` into the webview before page scripts
 * run; browsers never expose it. This keeps the check dependency-free.
 */
export function isTauri(): boolean {
  return '__TAURI_INTERNALS__' in window;
}
