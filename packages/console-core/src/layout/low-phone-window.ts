import { useSyncExternalStore } from "react";

import { LOW_PHONE_WINDOW } from "./window-size";

/** The query, or nothing where the page has no way to ask one (a render on a server, a document with no window behind it). */
function query(): MediaQueryList | undefined {
  return typeof window === "undefined" || typeof window.matchMedia !== "function" ? undefined : window.matchMedia(LOW_PHONE_WINDOW);
}

function subscribe(changed: () => void): () => void {
  const list = query();
  list?.addEventListener("change", changed);
  return () => list?.removeEventListener("change", changed);
}

/** Whether the console is drawn in a phone's window with little height ({@link LOW_PHONE_WINDOW}). */
export function useLowPhoneWindow(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches === true, () => false);
}
