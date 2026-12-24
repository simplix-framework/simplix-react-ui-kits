import { createContext, useContext, useEffect } from "react";

import { failureSentence } from "./submit-refusal";

/**
 * How a field tells its form that it is still at work on something the save depends on: a file
 * that is being uploaded when it is picked, whose id is the field's value only once the upload has
 * answered. The form holds its save while any field says so, and says why beside the button, since
 * a save sent meanwhile would write the record without the file. A field outside a form has no one
 * to tell and tells no one.
 */
export const RecordFormBusyContext = createContext<((key: string, busy: boolean) => void) | null>(null);

/**
 * Reports that the field is busy, for as long as it is; a field that goes away stops counting.
 *
 * @param key - The field's key, by which the form tells its fields apart
 * @param busy - Whether the field is at work now
 */
export function useFieldBusy(key: string, busy: boolean): void {
  const report = useContext(RecordFormBusyContext);
  useEffect(() => {
    if (!report || !busy) return;
    report(key, true);
    return () => report(key, false);
  }, [report, key, busy]);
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
  return said !== undefined && said !== own ? `${own} ${said}` : own;
}
