import { createContext, useContext, useEffect } from "react";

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
 * The sentence of a failed upload: the field's own, then what the server said when it said more.
 * The server's sentence alone ("internal server error") does not say that it is the file that failed.
 *
 * @param cause - What the upload rejected with
 * @param own - The field's sentence for a failed upload
 */
export function uploadFailureText(cause: unknown, own: string): string {
  const said = cause instanceof Error ? cause.message.trim() : "";
  return said && said !== own ? `${own} ${said}` : own;
}
