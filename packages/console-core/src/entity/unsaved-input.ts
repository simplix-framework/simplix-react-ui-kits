import { useEffect } from "react";

/** The forms on screen that hold input nobody saved. */
const holders = new Set<symbol>();

/**
 * Says that a form on screen holds input nobody saved, for as long as it does. `RecordForm` and
 * `ActionDialog` say it themselves; a screen that edits a draft of its own beside
 * `useUnsavedChanges` calls this with the same condition.
 *
 * <p>It is told while a save is on its way too, where the question on leaving is not asked: the input
 * is not kept until the server says so.
 *
 * @param held whether the form holds unsaved input
 */
export function useUnsavedInput(held: boolean): void {
  useEffect(() => {
    if (!held) return undefined;
    const holder = Symbol("unsaved input");
    holders.add(holder);
    return () => {
      holders.delete(holder);
    };
  }, [held]);
}

/**
 * Whether a form on screen holds input nobody saved. For what ends a screen from outside it, such as a
 * session that ran out, which has to know whether the reader loses anything.
 */
export function holdsUnsavedInput(): boolean {
  return holders.size > 0;
}
