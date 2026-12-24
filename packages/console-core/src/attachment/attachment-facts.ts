import { createFileFieldApi, type AttachmentRecord } from "@simplix-react/ui";

import type { AttachmentAddress } from "./attachment-viewer";

/** What a record says of one stored file beside the button that opens it. */
export interface AttachmentFacts {
  /** The name the file was stored under. */
  readonly name?: string;
  /** The file's size in bytes. */
  readonly sizeBytes?: number;
  /** The file's description, per language. */
  readonly descriptionI18n?: Readonly<Record<string, string>>;
}

/** The facts of the file an address names, out of what its group lists; nothing for a file the group does not list. */
export function attachmentFactsOf(listed: readonly AttachmentRecord[], attachmentId: string): AttachmentFacts | undefined {
  const one = listed.find((record) => record.attachmentId === attachmentId);
  if (!one) return undefined;
  return {
    ...(one.originalName ? { name: one.originalName } : {}),
    ...(one.fileSize != null ? { sizeBytes: one.fileSize } : {}),
    ...(one.descriptionI18n ? { descriptionI18n: one.descriptionI18n } : {}),
  };
}

/**
 * Reads the facts of one stored file from the list of its group
 * (`{basePath}/{entityId}/attachment/{group}/list`), the read a form's file field opens with.
 */
export async function fetchAttachmentFacts({ basePath, group, entityId, attachmentId }: AttachmentAddress): Promise<AttachmentFacts | undefined> {
  return attachmentFactsOf(await createFileFieldApi({ basePath, group, entityId }).list(), attachmentId);
}
