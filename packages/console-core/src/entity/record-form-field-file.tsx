import { useCallback, useEffect, useRef, useState } from "react";
import { FormFields, type AttachmentRecord } from "@simplix-react/ui";

import type { Common, FieldOf } from "./record-form-field-parts";
import { useFieldBusy } from "./record-form-busy";
import { heldFileId, ownFiles, sameFiles } from "./record-form-file";
import { useRecordFileApi } from "./use-record-file-api";

/**
 * One file kept with the record through its attachment endpoints. The file is uploaded when it is
 * picked and the field's value is its id, so the form's request names the file and never carries
 * it. A stored file the reader removes is only dropped from the value and the save removes it; a file
 * uploaded in this edit is deleted at once. On an edit the stored file is read first, and the field is drawn once it is known, so the
 * reader never faces an empty field over a record that has a file.
 */
export function FileField({ field, common, value, onChange }: { readonly field: FieldOf<"file">; readonly common: Common; readonly value: string; readonly onChange: (next: string) => void }) {
  const { basePath, group, entityId, tempEntityId, shared } = field.source;
  const api = useRecordFileApi(field.source);
  const [uploading, setUploading] = useState(false);
  // The form holds its save while a file is on its way: saved now, the record would not name it.
  useFieldBusy(field.key, uploading);
  const [files, setFiles] = useState<AttachmentRecord[]>([]);
  // What the record already stores, or null while it is being read. A new record stores nothing.
  const [stored, setStored] = useState<AttachmentRecord[] | null>(entityId || value ? null : []);
  const report = useRef(onChange);
  report.current = onChange;
  // The id last told to the form, so a redraw of the same files tells it nothing.
  const told = useRef(value);
  const opened = useRef(value);

  useEffect(() => {
    if (!entityId && !opened.current) return;
    let cancelled = false;
    api.list().then(
      (listed) => {
        if (cancelled) return;
        const own = ownFiles(listed, opened.current, shared === true);
        setFiles(own);
        setStored(own);
        // A group that is the field's alone tells the form the file it already holds.
        if (!shared && !opened.current) {
          const id = own[0]?.attachmentId ?? "";
          if (id !== told.current) {
            told.current = id;
            report.current(id);
          }
        }
      },
      () => {
        if (!cancelled) setStored([]);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [api, entityId, shared]);

  const change = useCallback((next: AttachmentRecord[]) => {
    setFiles((current) => (sameFiles(current, next) ? current : next));
    const id = heldFileId(next);
    if (id !== told.current) {
      told.current = id;
      report.current(id);
    }
  }, []);

  if (stored === null) return null;
  return (
    <FormFields.FileField
      {...common}
      value={files}
      initialAttachments={stored}
      api={api}
      config={{ maxAttachments: 1, deleteOnSave: true, maxFileSize: field.accept.maxFileSize, allowedMimeTypes: [...field.accept.mimeTypes], ...(field.accept.extensions ? { allowedExtensions: [...field.accept.extensions] } : {}) }}
      onChange={change}
      onUploadingChange={setUploading}
    />
  );
}
