import type { ReactNode } from "react";

import { READ_FAILED_NOTICE_KEY, type RecordNotice } from "./record-blocks";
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
  /** What the pane is titled by: the title the form or the record would have had. */
  readonly title: string;
  /** The screen's words (`useScreenWords`). */
  readonly words: ReadFailureWords;
  /** Reads again, usually the query's `refetch`. Absent, the kit's own retry reads again every read on screen that failed. */
  readonly onRetry?: () => void;
  /** Closes the pane. */
  readonly onClose?: () => void;
}

/**
 * What a pane draws in place of a record it could not read: its own head and close, the failure
 * and the way to read again.
 *
 * <p><b>An edit form has nothing to draw until its record answers.</b> Opened over nothing it
 * would save blanks over the record, so a failed edit read used to leave the pane to a fallback
 * that drew one grey line, or nothing: no title, no close, nothing to press. This is that pane
 * with the frame every record has, so the reader sees which screen failed, can ask again and can
 * leave. A record's own detail keeps its frame and draws {@link readFailureNotice} in it.
 */
export function RecordReadFailure({ title, words, onRetry, onClose }: RecordReadFailureProps): ReactNode {
  return <RecordDetail title={title} notices={[readFailureNotice(words, onRetry)]} sections={[]} onClose={onClose} />;
}
