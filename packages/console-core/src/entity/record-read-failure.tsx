import type { ReactNode } from "react";

import { READ_FAILED_NOTICE_KEY, type RecordNotice } from "./record-blocks";
import { UnreadableRecord } from "../layout/unreadable-record";
import { RecordDetail } from "./record-detail";

/** What a failed read says and offers: the two words of `useScreenWords` it is drawn with. */
export interface ReadFailureWords {
  /** What failed, in one sentence. */
  readonly readFailed: string;
  /** The verb that reads again. */
  readonly retry: string;
}

/**
 * The notice a record draws when its read failed: what failed and, where the read can be run
 * again, the verb that runs it.
 *
 * <p><b>A failure the reader can do nothing about sends them to reload the page.</b> A screen that
 * holds the read hands its `refetch` as `onRetry`, and the notice reads that one read again.
 * Without it the notice carries the kit's key alone, and where it is drawn (`RecordNotices`) the
 * kit offers its own retry, which reads again every read on screen that failed.
 *
 * @param words the screen's words (`useScreenWords`)
 * @param onRetry reads again, usually the query's `refetch`
 */
export function readFailureNotice(words: ReadFailureWords, onRetry?: () => void): RecordNotice {
  return { key: READ_FAILED_NOTICE_KEY, tone: "danger", title: words.readFailed, ...(onRetry ? { action: { label: words.retry, onClick: onRetry } } : {}) };
}

export interface RecordReadFailureProps {
  /** The title the form or the record would have had: a frame that names its content (a dialog) is titled by it. */
  readonly title: string;
  /** What the record is called on this screen (`label` of `useScreenWords`), which the sentence names. */
  readonly record: string;
  /** Whatever the read handed back: it decides whether the record is absent, out of range or unread. */
  readonly error: unknown;
  /** Reads again, usually the query's `refetch`; offered only for a read that failed. */
  readonly onRetry?: () => void;
  /** Closes the pane. */
  readonly onClose?: () => void;
}

/**
 * What a pane draws in place of a record it could not read: the record's frame and its close
 * around {@link UnreadableRecord}, the kit's one answer to a record that did not come back, which
 * stands where the record's name would.
 *
 * <p><b>An edit form has nothing to draw until its record answers.</b> Opened over nothing it
 * would save blanks over the record, so a failed edit read used to leave the pane to a fallback
 * that drew one grey line, or nothing: no title, no close, nothing to press. This is that pane
 * with the frame every record has, so the reader reads whether the record is gone, out of their
 * range or unread, can ask again where asking can help, and can leave. A record's own detail
 * keeps its frame and draws {@link readFailureNotice} in it.
 */
export function RecordReadFailure({ title, record, error, onRetry, onClose }: RecordReadFailureProps): ReactNode {
  return <RecordDetail title={title} head={<UnreadableRecord record={record} error={error} size="sm" onRetry={onRetry} />} sections={[]} onClose={onClose} />;
}
