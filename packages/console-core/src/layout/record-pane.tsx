import { createContext, useContext, useEffect, type ReactNode } from "react";
import { QueryClientContext, type Query, type QueryKey } from "@tanstack/react-query";
import { recordIsAbsent, recordIsOutOfScope } from "@simplix-react/api";
import { QueryFallbackPaneProvider } from "@simplix-react/ui";

/** The pane a page opened a record or its form in, whatever its presentation. */
export interface RecordPane {
  /** What the pane is titled by while the record gives it no name: the page's own title. */
  readonly title: string;
  /** The record the address names; absent for a new one. */
  readonly recordId?: string;
  /** Returns to the list. */
  readonly close: () => void;
}

/** The pane being drawn in, undefined outside one and inside a dialog that stands over it. */
export const RecordPaneContext = createContext<RecordPane | undefined>(undefined);

/** What a dialog holds: it has a frame of its own, and what is read in it is not the pane's record. */
export function OverRecordPane({ children }: { readonly children: ReactNode }) {
  return (
    <RecordPaneContext.Provider value={undefined}>
      <QueryFallbackPaneProvider value={undefined}>{children}</QueryFallbackPaneProvider>
    </RecordPaneContext.Provider>
  );
}

/** Whether a query's key names the record: the id is a segment of its address or one of its values. */
export function keyNamesRecord(key: QueryKey, recordId: string): boolean {
  const names = (part: unknown): boolean => {
    if (typeof part === "string") return part === recordId || part.split(/[/?&=]/).includes(recordId);
    if (typeof part === "number") return String(part) === recordId;
    if (typeof part !== "object" || part === null) return false;
    return Object.values(part).some(names);
  };
  return key.some(names);
}

/** The records whose reads a pane tells of itself, by how many panes do. */
const toldInPane = new Map<string, number>();

/**
 * Whether the failure of a read is told by the pane that waits for it, so the error dialog leaves it
 * alone: over the pane the dialog only repeats it, and the reader closes one to reach the other.
 */
export function isToldInPane(key: QueryKey): boolean {
  return [...toldInPane.keys()].some((recordId) => keyNamesRecord(key, recordId));
}

/** Says, for as long as the caller is drawn, that it tells of a failed read of the record. */
export function useToldInPane(recordId: string | undefined): void {
  useEffect(() => {
    if (recordId === undefined) return undefined;
    toldInPane.set(recordId, (toldInPane.get(recordId) ?? 0) + 1);
    return () => {
      const left = (toldInPane.get(recordId) ?? 1) - 1;
      if (left > 0) toldInPane.set(recordId, left);
      else toldInPane.delete(recordId);
    };
  }, [recordId]);
}

/** A read that failed and left nothing to draw, with the way to run it again. */
export interface UnreadRead {
  readonly error: unknown;
  readonly retry: () => void;
}

/** A failure a second read can change: not a record that is absent or out of the reader's range. */
const canBeRetried = (query: Query) => !recordIsAbsent(query.state.error) && !recordIsOutOfScope(query.state.error);

/**
 * The failed read behind a pane that has nothing to draw, or undefined where no read on screen failed
 * or a failed one still holds an earlier answer.
 *
 * <p>A form gives its fallback no error and a record gives its notice none, so the answer is taken
 * from the reads on screen: those whose key names the record, or every read on screen where the
 * record is not known (a record opened over another screen), of which the latest to fail is taken.
 * Among those that name the record the one with the shortest key is the record's own: a list or a
 * count behind the record names more than its id. Read as it is drawn: the
 * caller draws again when its read changes.
 */
export function useUnreadRead(recordId: string | undefined): UnreadRead | undefined {
  const client = useContext(QueryClientContext);
  if (!client) return undefined;
  const failed = client.getQueryCache().findAll({ type: "active", predicate: (query) => query.state.status === "error" && (recordId === undefined || keyNamesRecord(query.queryKey, recordId)) });
  if (failed.some((query) => query.state.data !== undefined)) return undefined;
  const [own] = [...failed].sort((a, b) => (recordId === undefined ? b.state.errorUpdatedAt - a.state.errorUpdatedAt : a.queryHash.length - b.queryHash.length));
  if (!own) return undefined;
  const again = new Set(failed.filter(canBeRetried).map((query) => query.queryHash));
  return { error: own.state.error, retry: () => void client.refetchQueries({ type: "active", predicate: (query) => again.has(query.queryHash) }) };
}
