import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getErrorMessage, getHttpStatus, isServerBreakdown, serverMessage, unansweredRequest } from "@simplix-react/api";
import { useTranslation } from "@simplix-react/i18n/react";

import { PACKAGE_NAMESPACE } from "./locales";
import type { SubmitRefusal } from "./record-form";
import { isSessionExpiry } from "./session-expiry";

/**
 * What a failed command left the reader without: `unreachable`, the server was not reached or its
 * gateway answered for it; `broken`, the server answered that it broke. In both the reader does not
 * know whether their work was kept, so the kit words them (`failure.<kind>`) and never repeats what
 * the browser or the breakdown said. Undefined for a refusal, which states its own reason.
 *
 * @param error whatever the command rejected with
 */
export function failureKind(error: unknown): "unreachable" | "broken" | undefined {
  const status = getHttpStatus(error);
  if (status === null) return error instanceof TypeError || (typeof DOMException !== "undefined" && error instanceof DOMException) ? "unreachable" : undefined;
  if (status === 502 || status === 503 || status === 504) return "unreachable";
  return isServerBreakdown(error) ? "broken" : undefined;
}

/**
 * The key of the sentence for a server out of reach. A command that met no answer may have been carried
 * out all the same: one that changes a record can be sent once more, and one sent as a `POST` (a new
 * record, a decision) may stand twice, so its reader is asked to look first.
 */
function unreachableKey(error: unknown): string {
  const method = unansweredRequest(error)?.method;
  if (method === undefined || method === "GET" || method === "HEAD") return "failure.unreachable";
  return method === "POST" ? "failure.unansweredSend" : "failure.unansweredChange";
}

/**
 * The sentence a failed command is told by: the server's own where it refused, the kit's where the
 * server was not reached or broke or the session had ended, and the screen's where the screen raised the
 * error itself.
 *
 * @param error whatever the command rejected with
 * @param t the translate function of the kit's entity catalog
 */
export function failureSentence(error: unknown, t: (key: string) => string): string | undefined {
  // The auth stack says so in a sentence of its own, which is English and names its attempts.
  if (isSessionExpiry(error)) return t("failure.signedOut");
  const kind = failureKind(error);
  if (kind !== undefined) return t(kind === "unreachable" ? unreachableKey(error) : `failure.${kind}`);
  const stated = serverMessage(error);
  if (stated !== undefined) return stated;
  // An error with a status and no sentence says 「HTTP 409」, which is nothing to a reader.
  if (getHttpStatus(error) !== null) return undefined;
  return error instanceof Error ? getErrorMessage(error).trim() || undefined : undefined;
}

/**
 * {@link failureSentence} in the reader's language, for a screen that catches the failure of a command
 * and tells it in a place of its own (a question that stays open, a notice, a toast). The words of a
 * command without an answer are then the ones the kit's own form and dialog use, and the screen's
 * sentence stands only where this answers none: `sentence(error) ?? t("notSaved")`.
 *
 * @returns `(error) => sentence`, `undefined` where nothing states a reason
 */
export function useFailureSentence(): (error: unknown) => string | undefined {
  const { t } = useTranslation(`${PACKAGE_NAMESPACE}/features`);
  return useCallback((error) => failureSentence(error, t), [t]);
}

type Values = Readonly<Record<string, unknown>>;

/**
 * The value a refused path names: the cell under the field where the path leads to one, the field
 * with a value of its own beside it (the unit of an amount), else the whole field.
 */
function valueAt(values: Values, key: string, path: string): unknown {
  const whole = values[key];
  if (!path.startsWith(`${key}.`) && !path.startsWith(`${key}[`)) return path in values ? [whole, values[path]] : whole;
  let at: unknown = whole;
  for (const step of path.slice(key.length).match(/[^.[\]]+/g) ?? []) {
    if (at === null || typeof at !== "object" || !(step in at)) return whole;
    at = (at as Values)[step];
  }
  return at;
}

/** Whether two values hold the same; a value that is neither a list nor a plain record (a file) is the same only as itself. */
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((one, index) => same(one, b[index]));
  if (!plainRecord(a) || !plainRecord(b)) return false;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => same(a[key], b[key]));
}

const plainRecord = (value: unknown): value is Values => typeof value === "object" && value !== null && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

/**
 * What is left of a refusal once the reader has changed some of what it named: the message of a
 * field goes when its value differs from the one that was sent, and so does the message of one cell
 * of a list when that cell does. A value put back to the one refused is refused again. A refusal
 * that named no field, or only fields the form does not draw, stands until the next submit.
 *
 * <p>The same object is answered while nothing has gone, so what follows a new refusal (the focus)
 * does not follow every keystroke.
 *
 * @param refusal the refusal of the last submit
 * @param sent the values that submit held
 * @param values the values as they stand
 */
export function standingRefusal(refusal: SubmitRefusal, sent: Values, values: Values): SubmitRefusal | undefined {
  const named = Object.keys(refusal.paths);
  if (named.length === 0) return refusal;
  const keyOf = (path: string) => refusal.keys[path] ?? path;
  const standing = named.filter((path) => same(valueAt(sent, keyOf(path), path), valueAt(values, keyOf(path), path)));
  if (standing.length === named.length) return refusal;
  if (standing.length === 0) return undefined;
  const fields: Record<string, string> = {};
  for (const path of standing) fields[keyOf(path)] ??= refusal.paths[path]!;
  return { ...refusal, fields, paths: Object.fromEntries(standing.map((path) => [path, refusal.paths[path]!])) };
}

/** Drops the refusal of each place on screen that shows one of the ended session. */
const signedOutHolders = new Set<() => void>();

/** How often the reader was signed in again over a screen that stood. */
let signIns = 0;

/**
 * Drops the refusals that ask the reader to sign in again. For a screen that signs the reader in again
 * over a form that still stands: the form then says nothing of a session that is back, and holds what
 * was typed to be sent once more. Every other refusal stays.
 *
 * <p>A command sent before that sign-in may fail only after it: a mutation answers once the reads its
 * `onSettled` asked for are in, and those wait for the sign-in too. Its refusal of the ended session is
 * not told either ({@link useSignedOutRefusal}).
 */
export function dropSignedOutRefusals(): void {
  signIns += 1;
  for (const drop of [...signedOutHolders]) drop();
}

/** Called as a command is sent; the answer says of its failure whether it is of a session the reader has since renewed. */
function commandSent(): (error: unknown) => boolean {
  const since = signIns;
  return (error) => signIns !== since && isSessionExpiry(error);
}

/**
 * For a screen that shows the refusal of a command in a place of its own, a question that stays open or
 * a notice over a form: what the ended session refused is over once the reader is signed in again over
 * that screen ({@link dropSignedOutRefusals}), whether the refusal stood by then or came after it.
 * {@link useFailureSentence} words it meanwhile.
 *
 * ```ts
 * const sent = useSignedOutRefusal(isSessionExpiry(refusal), () => setRefusal(undefined));
 * const over = sent();
 * save(values).catch((error) => (over(error) ? undefined : setRefusal(error)));
 * ```
 *
 * @param standing whether the refusal on screen now is one of the ended session
 * @param drop takes that refusal off the screen
 * @returns called as a command is sent, it answers the question to ask of that command's failure:
 *   whether the reader has signed in again since, so that nothing is to be told
 */
export function useSignedOutRefusal(standing: boolean, drop: () => void): () => (error: unknown) => boolean {
  const latest = useRef(drop);
  useEffect(() => {
    latest.current = drop;
  });
  useEffect(() => {
    if (!standing) return undefined;
    const holder = () => latest.current();
    signedOutHolders.add(holder);
    return () => {
      signedOutHolders.delete(holder);
    };
  }, [standing]);
  return commandSent;
}

/** The refusal of a form's last submit, without what the reader has changed since. */
export interface HeldRefusal {
  readonly refusal: SubmitRefusal | undefined;
  /**
   * Starts a submit: the refusal of the one before it goes. The answer holds what this submit was
   * refused with against the values it sent, and tells nothing of a session the reader has renewed
   * since it was sent.
   */
  readonly start: () => (error: unknown, refusal: SubmitRefusal, sent: Values) => void;
  /** Holds what the form itself refused before anything was sent. */
  readonly refuse: (refusal: SubmitRefusal, sent: Values) => void;
  /** Drops it: the reader moved to another step, or what it was refused over has changed. */
  readonly clear: () => void;
}

/**
 * Holds the refusal of a form's last submit and drops each message as its field changes
 * ({@link standingRefusal}), in one place for every kind of field.
 *
 * @param values the form's values as they stand
 */
export function useSubmitRefusal(values: Values): HeldRefusal {
  const [held, setHeld] = useState<{ readonly refusal: SubmitRefusal; readonly sent: Values } | undefined>(undefined);
  const refusal = useMemo(() => (held ? standingRefusal(held.refusal, held.sent, values) : undefined), [held, values]);
  const refuse = useCallback((next: SubmitRefusal, sent: Values) => setHeld({ refusal: next, sent }), []);
  const clear = useCallback(() => setHeld(undefined), []);
  const sentNow = useSignedOutRefusal(refusal?.signedOut === true, clear);
  const start = useCallback(() => {
    clear();
    const over = sentNow();
    return (error: unknown, next: SubmitRefusal, sent: Values) => {
      if (!over(error)) refuse(next, sent);
    };
  }, [clear, refuse, sentNow]);
  return { refusal, start, refuse, clear };
}
