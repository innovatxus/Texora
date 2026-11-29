/**
 * A change signal for browser storage and cookies, so hooks built on
 * useSyncExternalStore re-render after our own writes (the native "storage"
 * event only fires for other tabs). Reads and writes go through lib/storage.
 */

type Listener = () => void;
const listeners = new Set<Listener>();

/** Subscribes to storage and cookie changes from this tab and others. */
export function subscribeToBrowserState(listener: Listener): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Tells subscribers that storage or cookies changed in this tab. */
export function notifyBrowserStateChanged(): void {
  for (const listener of listeners) listener();
}
