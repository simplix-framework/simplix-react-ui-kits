import { useEffect } from "react";

/** The forms on screen that hold input nobody saved, each with whether the input outlives a change of the record's presentation. */
const holders = new Map<symbol, boolean>();

/** Options for {@link useUnsavedInput}. */
export interface UnsavedInputOptions {
  /** Whether the input is held in `useKeptRecordState`, which the switch between a record's presentations leaves as it is. */
  readonly kept?: boolean;
}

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
export function useUnsavedInput(held: boolean, { kept = false }: UnsavedInputOptions = {}): void {
  useEffect(() => {
    if (!held) return undefined;
    const holder = Symbol("unsaved input");
    holders.set(holder, kept);
    return () => {
      holders.delete(holder);
    };
  }, [held, kept]);
}

/**
 * Whether a form on screen holds input nobody saved. For what ends a screen from outside it, such as a
 * session that ran out, which has to know whether the reader loses anything.
 */
export function holdsUnsavedInput(): boolean {
  return holders.size > 0;
}

/** Whether a form on screen holds input that a change of the record's presentation would drop. */
export function dropsInputOnSwitch(): boolean {
  return [...holders.values()].some((kept) => !kept);
}
