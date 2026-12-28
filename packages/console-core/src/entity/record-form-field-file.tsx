import { useCallback, useEffect, useRef, useState } from "react";
import { useI18nEditLanguage } from "@simplix-react/i18n/react";
import { FormFields, type AttachmentRecord } from "@simplix-react/ui";

import type { Common, FieldOf } from "./record-form-field-parts";
import { useFieldBusy, useFieldFailed, useFieldHeld } from "./record-form-busy";
import { heldFileId, ownFiles, sameFiles, type RecordFormFile } from "./record-form-file";
import { useRecordFileApi } from "./use-record-file-api";

type Description = Readonly<Record<string, string>> | undefined;

/** Whether two descriptions say the same in every language; an empty text is no description. */
function sameDescription(a: Description, b: Description): boolean {
  const said = (one: Description) => Object.entries(one ?? {}).filter(([, text]) => text !== "");
  const left = said(a);
  const right = new Map(said(b));
  return left.length === right.size && left.every(([language, text]) => right.get(language) === text);
}

/**
 * One file kept with the record through its attachment endpoints. The file is uploaded when it is
 * picked and the field's value is its id, so the form's request names the file and never carries
 * it. A stored file the reader removes is only dropped from the value and the save removes it; a file
 * uploaded in this edit is deleted at once. A description the reader gives the file is held in the
 * value beside its id until the form is saved, in the languages the form edits in, and the save sends
 * it; the field asks the server for nothing about it. On an edit the stored file is read first, and the
 * field is drawn once it is known, so the reader never faces an empty field over a record that has a file.
 */
export function FileField({ field, common, value, onChange }: { readonly field: FieldOf<"file">; readonly common: Common; readonly value: RecordFormFile; readonly onChange: (next: RecordFormFile) => void }) {
  const { entityId, shared } = field.source;
  const api = useRecordFileApi(field.source);
  const language = useI18nEditLanguage();
  const [uploading, setUploading] = useState(false);
  // The form holds its save while a file is on its way: saved now, the record would not name it.
  useFieldBusy(field.key, uploading);
  // A file that could not be uploaded stays in the field and not in its value.
  const [failed, setFailed] = useState(0);
  useFieldFailed(field.key, failed > 0);
  // A stored file taken out can be put back until the save.
  const [heldOut, setHeldOut] = useState(0);
  useFieldHeld(field.key, heldOut > 0);
  const [files, setFiles] = useState<AttachmentRecord[]>([]);
  // What the record already stores, or null while it is being read. A new record stores nothing.
  const [stored, setStored] = useState<AttachmentRecord[] | null>(entityId || value.fileId ? null : []);
  const report = useRef(onChange);
  report.current = onChange;
  // The value last told to the form, so a redraw of the same files tells it nothing.
  const told = useRef(value);
  const opened = useRef(value.fileId);
  // The description the server holds for each file the field has met: a stored one as read, an
  // upload as its upload answered. A description that differs from it is the reader's, held for the save.
  const answered = useRef(new Map<string, Description>());

  const tell = useCallback((next: RecordFormFile) => {
    if (next.fileId === told.current.fileId && sameDescription(next.descriptionI18n, told.current.descriptionI18n)) return;
    told.current = next;
    report.current(next);
  }, []);

  useEffect(() => {
    if (!entityId && !opened.current) return;
    let cancelled = false;
    api.list().then(
      (listed) => {
        if (cancelled) return;
        const own = ownFiles(listed, opened.current, shared === true);
        own.forEach((one) => answered.current.set(one.attachmentId ?? "", one.descriptionI18n));
        setFiles(own);
        setStored(own);
        // A group that is the field's alone tells the form the file it already holds.
        if (!shared && !opened.current) tell({ fileId: own[0]?.attachmentId ?? "" });
      },
      () => {
        if (!cancelled) setStored([]);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [api, entityId, shared, tell]);

  const change = useCallback(
    (next: AttachmentRecord[]) => {
      setFiles((current) => (sameFiles(current, next) ? current : next));
      for (const one of next) {
        const id = one.attachmentId ?? "";
        if (!answered.current.has(id)) answered.current.set(id, one.descriptionI18n);
      }
      const fileId = heldFileId(next);
      const description = next.find((one) => one.attachmentId === fileId)?.descriptionI18n;
      const held = fileId !== "" && !sameDescription(description, answered.current.get(fileId));
      tell(held ? { fileId, descriptionI18n: { ...description } } : { fileId });
    },
    [tell],
  );

  if (stored === null) return null;
  return (
    <FormFields.FileField
      {...common}
      value={files}
      initialAttachments={stored}
      api={api}
      languages={language.languages}
      selectedLanguage={language.selectedLanguage}
      onLanguageChange={language.onLanguageChange}
      config={{ maxAttachments: 1, deleteOnSave: true, maxFileSize: field.accept.maxFileSize, allowedMimeTypes: [...field.accept.mimeTypes], ...(field.accept.extensions ? { allowedExtensions: [...field.accept.extensions] } : {}), ...(field.accept.typeRefusal ? { typeRefusalMessage: field.accept.typeRefusal } : {}) }}
      onChange={change}
      onUploadingChange={setUploading}
      onFailedCountChange={setFailed}
      onHeldRemovalsChange={setHeldOut}
    />
  );
}
