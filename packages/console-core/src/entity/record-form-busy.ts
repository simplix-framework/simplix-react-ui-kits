import { createContext, useContext, useEffect, useId } from "react";
import { getHttpStatus } from "@simplix-react/api";

import { sentencesTogether } from "./record-form-rules";
import { failureSentence } from "./submit-refusal";

/**
 * What a field holds that its value does not say: a file on its way, one that could not be uploaded, or a stored one
 * taken out that can still be put back.
 */
export interface RecordFieldReport {
  /** The form's field it stands in: for a cell of a repeated field, that field and not the cell's column. */
  readonly key: string;
  readonly state: "busy" | "failed" | "held";
}

/**
 * How a field tells its form that its value does not name what the reader gave it. A file is uploaded
 * when it is picked, and its id is the field's value only once the upload has answered. While it is on
 * its way the form holds its save and says why beside the button; a file that could not be uploaded is
 * an error of the field until the reader sent it again or removed it. Either way a save sent meanwhile
 * would write the record without the file. Each report is told apart by its `source`, since the rows of a
 * repeated field report under one key. A field outside a form has no one to tell and tells no one.
 */
export const RecordFormReportContext = createContext<((source: string, report: RecordFieldReport | undefined) => void) | null>(null);

/** The key of the form's own field the parts under it report for; `null` at the form itself. */
export const RecordFieldOwnerContext = createContext<string | null>(null);

function useFieldReport(key: string, state: RecordFieldReport["state"], standing: boolean): void {
  const report = useContext(RecordFormReportContext);
  const owner = useContext(RecordFieldOwnerContext) ?? key;
  const source = useId();
  useEffect(() => {
    if (!report || !standing) return;
    report(source, { key: owner, state });
    return () => report(source, undefined);
  }, [report, source, owner, state, standing]);
}

/**
 * Reports that the field is busy, for as long as it is; a field that goes away stops counting.
 *
 * @param key - The field's key, by which the form tells its fields apart
 * @param busy - Whether the field is at work now
 */
export function useFieldBusy(key: string, busy: boolean): void {
  useFieldReport(key, "busy", busy);
}

/**
 * Reports that a file the reader gave the field could not be uploaded, for as long as it stands there.
 * The form takes it as an error of the field: it is said under the field and in the summary, the save is
 * held, and a press on the button leads to the field.
 *
 * @param key - The key of a field the form draws; a part of a field reports for the field it stands in
 * @param failed - Whether a file that could not be uploaded stands in the field now
 */
export function useFieldFailed(key: string, failed: boolean): void {
  useFieldReport(key, "failed", failed);
}

/**
 * Reports that a stored file taken out of the field can still be put back, for as long as it can. The way back stands
 * in the field alone, so the form keeps the field mounted over another tab; it holds no save and is no error.
 *
 * @param key - The field's key, by which the form tells its fields apart
 * @param held - Whether a file can be put back now
 */
export function useFieldHeld(key: string, held: boolean): void {
  useFieldReport(key, "held", held);
}

/** The statuses by which a server says that it does not take the file it was sent. */
const FILE_REFUSED_STATUSES: ReadonlySet<number | null> = new Set([400, 413, 415, 422]);

/**
 * Whether a failed upload is the server's answer about the file itself, which the same file gets
 * again: such a row offers another file, where one that did not arrive is sent again.
 *
 * @param cause - What the upload rejected with
 */
export function uploadRefusesFile(cause: unknown): boolean {
  return FILE_REFUSED_STATUSES.has(getHttpStatus(cause));
}

/**
 * The sentence of a failed upload: the field's own, then the reason ({@link failureSentence}): what
 * the server said when it refused, or the kit's words for a server that was not reached or broke.
 * The reason alone does not say that it is the file that failed.
 *
 * @param cause - What the upload rejected with
 * @param own - The field's sentence for a failed upload
 * @param t - The translate function of the kit's entity catalog
 */
export function uploadFailureText(cause: unknown, own: string, t: (key: string) => string): string {
  const said = failureSentence(cause, t);
  return said !== undefined && said !== own ? sentencesTogether([own, said]) : own;
}
