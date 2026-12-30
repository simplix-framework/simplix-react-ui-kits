import { createContext, useCallback, useContext, useState, useSyncExternalStore } from "react";

/** What the parts of one open record hold, by the name each gave it. */
export interface KeptRecordState {
  readonly read: (name: string) => unknown;
  readonly holds: (name: string) => boolean;
  readonly write: (name: string, value: unknown) => void;
  readonly subscribe: (listener: () => void) => () => void;
}

/** An empty state for a record that has just been opened. */
function createKeptRecordState(): KeptRecordState {
  const values = new Map<string, unknown>();
  const listeners = new Set<() => void>();
  return {
    read: (name) => values.get(name),
    holds: (name) => values.has(name),
    write: (name, value) => {
      if (values.has(name) && Object.is(values.get(name), value)) return;
      values.set(name, value);
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** The state of the record being drawn; undefined where nothing around the record keeps one. */
export const KeptRecordStateContext = createContext<KeptRecordState | undefined>(undefined);

/**
 * What the record a page draws keeps, begun anew whenever another view or another record is drawn.
 *
 * @param drawn names the view and the record on screen
 */
export function useKeptRecordStateOf(drawn: string): KeptRecordState {
  const [open, setOpen] = useState(() => ({ drawn, state: createKeptRecordState() }));
  if (open.drawn === drawn) return open.state;
  // Set while rendering, so that no part of the new record is drawn over what the one before it held.
  const next = { drawn, state: createKeptRecordState() };
  setOpen(next);
  return next.state;
}

/**
 * A `useState` for a part of a record that the reader's switch between a panel, a drawer, a dialog
 * and the page leaves as it is. The switch mounts the record anew in another place, which drops
 * whatever a `useState` held: the tab the reader was on, the boxes ticked in a grid. The value lasts
 * as long as the same record stays open; closed, opened to edit or left for another record, it
 * starts anew.
 *
 * <p>Outside a `CrudPage` it is a plain `useState`. A setter called after the switch, by a save that
 * was on its way, reaches the record where it is drawn now.
 *
 * @param name tells the value apart from the others of the record
 * @param initial the value until one is set
 */
export function useKeptRecordState<T>(name: string, initial: T | (() => T)): [T, (next: T | ((previous: T) => T)) => void] {
  const [own] = useState(createKeptRecordState);
  const kept = useContext(KeptRecordStateContext) ?? own;
  const [first] = useState(initial);
  const read = useCallback((): T => (kept.holds(name) ? (kept.read(name) as T) : first), [kept, name, first]);
  const value = useSyncExternalStore(kept.subscribe, read, read);
  const write = useCallback(
    (next: T | ((previous: T) => T)) => kept.write(name, typeof next === "function" ? (next as (previous: T) => T)(read()) : next),
    [kept, name, read],
  );
  return [value, write];
}
