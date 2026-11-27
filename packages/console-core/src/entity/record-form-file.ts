import type { AttachmentRecord } from "@simplix-react/ui";

/** Where a form's file is stored: the record's attachment endpoints, by the framework's attachment address. */
export interface RecordFileSource {
  /** The base of the record's attachment endpoints, such as `/api/v1/agreement/document`. */
  readonly basePath: string;
  /** The attachment group the file is stored under, one the server allows. */
  readonly group: string;
  /** The saved record, on an edit. Absent, the file is uploaded under `tempEntityId`. */
  readonly entityId?: string;
  /**
   * The id a new record's upload is kept under until the record exists. The create request names
   * it, and the server moves the file to the record it creates.
   */
  readonly tempEntityId: string;
  /** The group holds files of other fields too, so only the field's own file is drawn from it. */
  readonly shared?: boolean;
}

/** What a form's file may be. */
export interface RecordFileRule {
  /** The largest file taken, in bytes. */
  readonly maxFileSize: number;
  /** The media types taken (`application/pdf`). */
  readonly mimeTypes: readonly string[];
  /** The file name endings taken, where the media type alone does not tell. */
  readonly extensions?: readonly string[];
}

/**
 * The files of a group that belong to one field: the field's stored file where it names one, every
 * file of the group where the group is the field's alone, and none where the group is shared and
 * the field stores nothing yet.
 *
 * @param listed the files the server lists for the group
 * @param stored the id the field holds, or `""`
 * @param shared whether other fields store files in the group
 */
export function ownFiles(listed: readonly AttachmentRecord[], stored: string, shared: boolean): AttachmentRecord[] {
  if (stored) return listed.filter((one) => one.attachmentId === stored);
  return shared ? [] : [...listed];
}

/** The id a field holds for the files it now draws: the last one added, or `""` for none. */
export function heldFileId(files: readonly AttachmentRecord[]): string {
  return files[files.length - 1]?.attachmentId ?? "";
}

/** Whether two lists draw the same files in the same order. */
export function sameFiles(current: readonly AttachmentRecord[], next: readonly AttachmentRecord[]): boolean {
  return current.length === next.length && current.every((one, index) => one.attachmentId === next[index]?.attachmentId);
}

/**
 * Why a picked picture is not taken before it is sent, or nothing where it may be: too large, or
 * of a type the field does not take.
 *
 * @param picked the file's size in bytes and its media type
 * @param rule what the field takes
 */
export function imageFileRefusal(picked: { readonly size: number; readonly type: string }, rule: RecordFileRule): "tooLarge" | "wrongType" | undefined {
  if (rule.mimeTypes.length > 0 && !rule.mimeTypes.includes(picked.type)) return "wrongType";
  if (picked.size > rule.maxFileSize) return "tooLarge";
  return undefined;
}
