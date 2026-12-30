import type { AttachmentRecord } from "@simplix-react/ui";

import { sentencesTogether } from "./record-form-rules";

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
  /**
   * Told after the server stored or deleted a file of the group: what a screen reads again when
   * the file is in use elsewhere the moment it is stored (an installation's logo).
   */
  readonly onStored?: () => void;
  /** The group holds files of other fields too, so only the field's own file is drawn from it. */
  readonly shared?: boolean;
  /**
   * The file is sent straight to the storage, against a ticket the server issues, and not through
   * the server: for a file too large to pass through it (a video). The record's attachment
   * endpoints then serve `upload-ticket` and `upload-complete`.
   */
  readonly directUpload?: boolean;
  /**
   * A download saves the file from an address the server names, against a ticket it issues, and
   * not as bytes read through the server into memory: for a file too large to hold there (a
   * video). The record's attachment endpoints then serve `download-ticket`. Only the `file` field
   * offers a download.
   */
  readonly directDownload?: boolean;
  /**
   * The files are public and the record's attachment endpoints serve neither `download` nor
   * `thumbnail` (an installation's logo): the field draws and saves a file from the address its
   * record carries. Absent, the field reads a file through those endpoints with the reader's
   * sign-in, since the address of a file kept private answers nobody and one of another origin
   * is opened by the browser and not saved.
   */
  readonly publicRead?: boolean;
}

/**
 * What a `file` field holds in the form: the id of the file it keeps (`""` for none) and, while the
 * reader changed the file's description and the form is not saved, that description per language.
 * The save sends both, and the server stores the description on the file with the record; a form
 * left unsaved drops it.
 */
export interface RecordFormFile {
  readonly fileId: string;
  readonly descriptionI18n?: Readonly<Record<string, string>>;
}

/** What a form's file may be. */
export interface RecordFileRule {
  /** The largest file taken, in bytes. */
  readonly maxFileSize: number;
  /** The media types taken (`application/pdf`). */
  readonly mimeTypes: readonly string[];
  /** The file name endings taken, where the media type alone does not tell. */
  readonly extensions?: readonly string[];
  /**
   * The sentence a picked file of another type or ending is refused with, in place of the field's
   * own wording: for a field that takes one kind of file, in the words its server refuses with.
   */
  readonly typeRefusal?: string;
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

/**
 * The refusal of a picked file, with the file named in front of it. The field may still hold the row of an earlier file
 * whose upload failed, and a refusal under that row was read as the reason of the earlier one.
 *
 * @param picked the file that was refused
 * @param reason why, in the reader's language
 */
export function refusedOf(picked: Pick<File, "name">, reason: string): string {
  return `${picked.name}: ${reason}`;
}

/** How the content of a picture starts, for the types a browser names a file by its ending alone. */
const PICTURE_SIGNATURE: Readonly<Record<string, (head: Uint8Array) => boolean>> = {
  "image/png": (head) => [0x89, 0x50, 0x4e, 0x47].every((byte, at) => head[at] === byte),
  "image/jpeg": (head) => head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff,
  "image/gif": (head) => String.fromCharCode(...head.slice(0, 4)) === "GIF8",
  "image/webp": (head) => String.fromCharCode(...head.slice(0, 4)) === "RIFF" && String.fromCharCode(...head.slice(8, 12)) === "WEBP",
};

/**
 * Whether a picked file is a picture by its name alone. A browser reads a file's type from its
 * ending, so a text file named `photo.jpg` reads as a JPEG and is refused by the server only after
 * it was sent; the first bytes tell it before. A picture of another of the known types passes, and
 * so does a file of a type not known here or one the browser cannot read: the server judges those.
 *
 * @param picked the file, whose media type the field already takes
 */
export async function pictureByNameAlone(picked: Blob): Promise<boolean> {
  if (!PICTURE_SIGNATURE[picked.type]) return false;
  try {
    const head = new Uint8Array(await picked.slice(0, 12).arrayBuffer());
    return !Object.values(PICTURE_SIGNATURE).some((starts) => starts(head));
  } catch {
    return false;
  }
}

function uploadedAt(record: AttachmentRecord): number {
  const value = record.createdAt;
  return typeof value === "string" ? Date.parse(value) || 0 : 0;
}

/** The files of a group, the newest upload first: files uploaded one at a time all carry the same order. */
export function newestFirst(listed: readonly AttachmentRecord[]): AttachmentRecord[] {
  return [...listed].sort((a, b) => uploadedAt(b) - uploadedAt(a));
}

/**
 * The id a sealed file field holds once its group is read: the record's own value while the group
 * still has that file, otherwise the newest file, otherwise none. Saving then corrects a column
 * that named nothing or a deleted file.
 *
 * @param stored the id the record held when the form opened, or `""`
 * @param listed the files the server lists for the group
 */
export function sealedHeldId(stored: string, listed: readonly AttachmentRecord[]): string {
  if (stored && listed.some((record) => record.attachmentId === stored)) return stored;
  return newestFirst(listed)[0]?.attachmentId ?? "";
}

/**
 * The one file of a sealed field whose original may be opened: the file the saved record named
 * when the form opened, where the group holds it. A file the field filled in, one uploaded in this
 * edit and any file of an unsaved record show their name and size only, until the record is saved.
 *
 * @param stored the id the record held when the form opened, or `""`
 * @param listed the files the server listed then
 * @param saved whether the record exists
 */
export function sealedViewableId(stored: string, listed: readonly AttachmentRecord[], saved: boolean): string | null {
  if (!saved || !stored) return null;
  return listed.some((record) => record.attachmentId === stored) ? stored : null;
}

/** The id a field holds after a file is deleted: unchanged unless the deleted file was the one held. */
export function heldAfterDelete(held: string, deleted: string, remaining: readonly AttachmentRecord[]): string {
  if (held !== deleted) return held;
  return newestFirst(remaining)[0]?.attachmentId ?? "";
}

/** The file endings a reader knows the common media types by. */
const TYPE_NAME: Readonly<Record<string, string>> = { "image/png": "PNG", "image/jpeg": "JPG", "application/pdf": "PDF" };

/** The names the taken media types are listed by (`PNG`, `JPG`, `PDF`); another type by its subtype. */
export function fileTypeNames(mimeTypes: readonly string[]): string[] {
  return mimeTypes.map((mime) => TYPE_NAME[mime] ?? (mime.split("/").pop() ?? mime).toUpperCase());
}

/**
 * Whether a sealed field offers an upload: not before its group is known and not after a failed
 * read, since an empty field over a record that holds a file invites a second upload.
 *
 * @param state how the read of the group stands
 * @param count the files drawn, an upload in flight among them
 */
export function offersUpload(state: "loading" | "failed" | "ready", count: number): boolean {
  return state === "ready" && count < 1;
}

/**
 * The one line under a sealed field. A failed read keeps its sentence beside what the server
 * refused, because it alone explains the missing upload; any other message of the field's own is
 * its latest word.
 */
export function sealedFieldError(own: string, refused: string | undefined, listFailed: boolean): string | undefined {
  if (listFailed) return sentencesTogether([own, refused ?? ""].filter((said) => said !== "")) || undefined;
  return own || refused || undefined;
}

/** The hue a file's mark is drawn in, by what kind of file it is. */
export type FileHue = "rose" | "blue" | "green" | "amber" | "violet" | "slate";

const ENDING_HUE: Readonly<Record<string, FileHue>> = {
  PDF: "rose",
  DOC: "blue",
  DOCX: "blue",
  HWP: "blue",
  HWPX: "blue",
  TXT: "slate",
  XLS: "green",
  XLSX: "green",
  CSV: "green",
  PPT: "amber",
  PPTX: "amber",
  ZIP: "amber",
  PNG: "violet",
  JPG: "violet",
  JPEG: "violet",
  GIF: "violet",
  WEBP: "violet",
};

/**
 * What a file's mark says: its ending in capitals and the hue of its kind. The ending is read from
 * the name where the name has one of up to four letters and digits, and from the media type
 * otherwise; a file with neither is marked `FILE`.
 *
 * @param name - The file's name, as it was uploaded
 * @param mimeType - The media type the server recorded
 */
export function fileMark(name: string | undefined, mimeType: string | undefined): { readonly ending: string; readonly hue: FileHue } {
  const fromName = /\.([A-Za-z0-9]{1,4})$/.exec(name ?? "")?.[1];
  const ending = (fromName ?? (mimeType ? fileTypeNames([mimeType])[0] : undefined) ?? "FILE").toUpperCase().slice(0, 4);
  return { ending, hue: ENDING_HUE[ending] ?? (mimeType?.startsWith("image/") ? "violet" : "slate") };
}

/** Whether a file is a picture, which is opened in place where another file is saved. */
export function isPicture(mimeType: string | undefined): boolean {
  return Boolean(mimeType?.startsWith("image/"));
}
