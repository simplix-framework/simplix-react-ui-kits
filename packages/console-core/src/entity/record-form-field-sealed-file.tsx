import { useEffect, useRef, useState } from "react";
import { LockKeyholeIcon, LockKeyholeOpenIcon, Trash2Icon, XIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { ConfirmDialog, FieldWrapper, Stack, formatBytes, type AttachmentRecord } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import type { Common, FieldOf } from "./record-form-field-parts";
import { fileMark, fileTypeNames, heldAfterDelete, imageFileRefusal, offersUpload, pictureByNameAlone, refusedOf, sealedFieldError, sealedHeldId, sealedViewableId } from "./record-form-file";
import { FailedUploadActions, FileAction, FileDrop, FileRow, FileTile, HeldRemoval, PickedFilePreview, type FailedUpload } from "./record-form-file-parts";
import { useFieldBusy, useFieldFailed, useFieldHeld, uploadRefusesFile } from "./record-form-busy";
import { useFileMessage } from "./use-file-message";
import { useRecordFileApi } from "./use-record-file-api";
import { imageInputStyle } from "./record-form.style";

/**
 * One file the server encrypts as it stores it and issues no address for (an ID document). The
 * field draws the file's name and size and nothing of its content, no thumbnail and no download: its
 * mark is a lock. A file picked in this edit is previewed from the reader's own copy, so a wrong or an
 * unmasked document is seen before it is saved; the field forgets the copy with the form. The file is uploaded when picked or dropped, and the field's value is
 * its id. A file uploaded in this edit is deleted at once when removed; the file the saved record
 * named when the form opened is only dropped from the value and removed by the save, which the field says with the way back.
 * An upload on its way can be stopped, and one that failed stays as a row to send again, or to choose another for where the
 * server refused it. The original is opened only by the screen, through `onView`, and only for the
 * file the saved record named when the form opened.
 */
export function SealedFileField({ field, common, value, onChange }: { readonly field: FieldOf<"sealedFile">; readonly common: Common; readonly value: string; readonly onChange: (next: string) => void }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const { basePath, group, entityId, tempEntityId } = field.source;
  const api = useRecordFileApi(field.source);
  const [rows, setRows] = useState<AttachmentRecord[]>([]);
  // A saved record's group is read once; the field draws nothing until it is known.
  const [state, setState] = useState<"loading" | "failed" | "ready">(entityId ? "loading" : "ready");
  const [viewable, setViewable] = useState<string | null>(null);
  const [uploading, setUploading] = useState<{ readonly name: string; readonly controller: AbortController } | null>(null);
  const [failed, setFailed] = useState<FailedUpload | null>(null);
  // The reader's own copy of the file uploaded in this edit, which the server answers with no address for.
  const [own, setOwn] = useState<{ readonly attachmentId: string; readonly file: File } | null>(null);
  // The file the saved record named, once this edit took it out or put another in its place.
  const [heldOut, setHeldOut] = useState<{ readonly row: AttachmentRecord; readonly viewable: boolean } | null>(null);
  // How often the group was asked for again: a read the ended session refused is, once the reader is signed in.
  const [again, setAgain] = useState(0);
  const { message, say, ask } = useFileMessage(() => {
    if (state !== "failed") return;
    setState("loading");
    setAgain((times) => times + 1);
  });
  const [removing, setRemoving] = useState<AttachmentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const report = useRef(onChange);
  report.current = onChange;
  // The id last told to the form, and the one the record held when the form opened.
  const held = useRef(value);
  const opened = useRef(value).current;
  const tell = (next: string) => {
    if (next === held.current) return;
    held.current = next;
    report.current(next);
  };

  useEffect(() => {
    if (!entityId) return;
    let cancelled = false;
    const told = ask(t("recordForm.sealedFile.listFailed"));
    api.list().then(
      (listed) => {
        if (cancelled) return;
        setRows(listed);
        setViewable(sealedViewableId(opened, listed, true));
        tell(sealedHeldId(opened, listed));
        setState("ready");
      },
      (cause: unknown) => {
        if (cancelled) return;
        if (told(cause)) setState("failed");
        else setAgain((times) => times + 1);
      },
    );
    return () => {
      cancelled = true;
    };
    // Read once for the record: the id is the one the form opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, entityId, again]);

  // What the server refuses after a message of the field's own is the newer word; a failed read
  // stays, because it alone explains why no upload is offered, and so does the reason a file here could
  // not be uploaded: what the form says of it is that it did not arrive.
  const refused = common.error;
  useEffect(() => {
    if (refused && state !== "failed" && !failed) say("");
    // Keyed on the server's refusal alone: a later message of the field's own is not cleared by it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refused]);

  // The form holds its save while the file is on its way: saved now, the record would not name it.
  useFieldBusy(field.key, uploading !== null);
  useFieldFailed(field.key, failed !== null);
  useFieldHeld(field.key, heldOut !== null);
  // An upload still running when the field goes away is stopped with it.
  useEffect(() => () => uploading?.controller.abort(), [uploading]);

  // What the field takes, for a refusal to say again.
  const limits = { types: fileTypeNames(field.accept.mimeTypes).join(" · "), size: formatBytes(field.accept.maxFileSize) };
  // `replaced` is the row a file was dropped on: the new file takes its place once it is stored, never before.
  const upload = async (picked: File, replaced?: AttachmentRecord) => {
    // A file refused here stands in the field as one the server refused does: the reader gave it to the record, and a save
    // sent past it would write the record without a word of it.
    const refuse = (reason: string) => {
      setFailed({ file: picked, refused: true });
      say(refusedOf(picked, reason));
    };
    const refusal = imageFileRefusal(picked, field.accept);
    if (refusal) {
      refuse(t(`recordForm.sealedFile.${refusal}`, limits));
      return;
    }
    const controller = new AbortController();
    const told = ask(t("recordForm.sealedFile.uploadFailed"));
    say("");
    setFailed(null);
    setUploading({ name: picked.name, controller });
    try {
      if (await pictureByNameAlone(picked)) {
        refuse(t("recordForm.file.notPicture", limits));
        return;
      }
      if (controller.signal.aborted) return;
      const record = await api.upload(picked, undefined, controller.signal);
      setRows((current) => [record, ...current.filter((row) => !replaced || row.attachmentId !== replaced.attachmentId)]);
      if (record.attachmentId) {
        setOwn({ attachmentId: record.attachmentId, file: picked });
        tell(record.attachmentId);
      }
      if (replaced?.attachmentId && replaced.attachmentId === opened) setHeldOut({ row: replaced, viewable: viewable === opened });
      if (replaced?.attachmentId && replaced.attachmentId === viewable) setViewable(null);
      // The file the saved record named is removed by the save; one uploaded in this edit belongs to no record.
      if (replaced?.attachmentId && replaced.attachmentId !== opened) void api.delete(replaced.attachmentId).catch(() => undefined);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setFailed({ file: picked, refused: uploadRefusesFile(cause) });
        told(cause);
      }
    } finally {
      setUploading(null);
    }
  };

  // Drops a file from the rows and the value; the server is asked to delete nothing here.
  const drop = (target: AttachmentRecord) => {
    const remaining = rows.filter((row) => row.attachmentId !== target.attachmentId);
    setRows(remaining);
    if (viewable === target.attachmentId) setViewable(null);
    if (own?.attachmentId === target.attachmentId) setOwn(null);
    tell(heldAfterDelete(held.current, target.attachmentId ?? "", remaining));
    say("");
  };

  // The file the saved record named when the form opened is removed with the save, which commits
  // the field's value; a file uploaded in this edit belongs to no saved record and is deleted now.
  const requestRemove = (row: AttachmentRecord) => {
    if (!opened || row.attachmentId !== opened) {
      setRemoving(row);
      return;
    }
    setHeldOut({ row, viewable: viewable === opened });
    drop(row);
  };

  // Puts the saved record's file back in the empty field, as it stood before it was taken out.
  const restore = () => {
    if (!heldOut) return;
    setRows([heldOut.row]);
    if (heldOut.viewable) setViewable(opened);
    tell(opened);
    setHeldOut(null);
  };

  const remove = async () => {
    const target = removing;
    if (!target?.attachmentId) return;
    setDeleting(true);
    const told = ask(t("recordForm.sealedFile.removeFailed"));
    try {
      await api.delete(target.attachmentId);
      drop(target);
    } catch (cause) {
      told(cause);
    } finally {
      setDeleting(false);
      setRemoving(null);
    }
  };

  if (state === "loading") return null;
  const disabled = Boolean(common.disabled);
  const { onView } = field;
  const several = () => say(t("recordForm.file.oneAtATime"));
  return (
    <FieldWrapper {...common} error={sealedFieldError(message, refused, state === "failed")}>
      <Stack gap="xs">
        {rows.map((row) => (
          <FileRow
            key={row.attachmentId}
            mark={
              <FileTile hue="slate">
                <LockKeyholeIcon />
              </FileTile>
            }
            name={row.originalName ?? t("recordForm.sealedFile.unnamed")}
            caption={[fileMark(row.originalName ?? undefined, row.mimeType ?? undefined).ending, row.fileSize != null ? formatBytes(row.fileSize) : null, t("recordForm.sealedFile.sealed")].filter(Boolean).join(" · ")}
            taking={disabled || uploading ? undefined : { onPick: (picked) => void upload(picked, row), onSeveral: several }}
          >
            {own && row.attachmentId === own.attachmentId ? <PickedFilePreview file={own.file} /> : null}
            {onView && row.attachmentId && row.attachmentId === viewable ? <FileAction name={field.viewLabel ?? t("recordForm.sealedFile.view")} icon={<LockKeyholeOpenIcon />} onClick={() => onView(row.attachmentId ?? "")} /> : null}
            <FileAction name={t("recordForm.sealedFile.remove", { name: row.originalName ?? "" })} icon={<Trash2Icon />} disabled={disabled} onClick={() => requestRemove(row)} />
          </FileRow>
        ))}
        {uploading ? (
          <FileRow
            state="uploading"
            mark={
              <FileTile hue="slate">
                <LockKeyholeIcon />
              </FileTile>
            }
            name={uploading.name}
            caption={t("recordForm.file.uploading")}
          >
            <FileAction name={t("recordForm.file.cancel")} icon={<XIcon />} onClick={() => uploading.controller.abort()} />
          </FileRow>
        ) : null}
        {failed && !uploading ? (
          <FileRow
            state="failed"
            mark={
              <FileTile hue="slate">
                <LockKeyholeIcon />
              </FileTile>
            }
            name={failed.file.name}
            caption={t("recordForm.file.failed")}
            taking={disabled ? undefined : { onPick: (picked) => void upload(picked, rows[0]), onSeveral: several }}
          >
            <FailedUploadActions
              failed={failed}
              disabled={disabled}
              onRetry={() => void upload(failed.file, rows[0])}
              onChoose={() => input.current?.click()}
              onDismiss={() => {
                setFailed(null);
                say("");
              }}
            >
              <PickedFilePreview file={failed.file} />
            </FailedUploadActions>
          </FileRow>
        ) : null}
        {offersUpload(state, rows.length + (uploading ? 1 : 0)) && !failed ? (
          <FileDrop name={t("recordForm.file.upload")} takes={t("recordForm.file.takes", limits)} disabled={disabled} taking={{ onPick: (picked) => void upload(picked), onSeveral: several }} onOpen={() => input.current?.click()} />
        ) : null}
        {heldOut ? <HeldRemoval name={heldOut.row.originalName ?? t("recordForm.sealedFile.unnamed")} onRestore={rows.length > 0 || uploading || disabled ? undefined : restore} /> : null}
      </Stack>
      <input
        ref={input}
        type="file"
        accept={field.accept.mimeTypes.join(",")}
        {...slotAttributes(imageInputStyle, {})}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          // The same file picked again after a removal has to be told again.
          event.target.value = "";
          // Where a file already stands in the field, this one was chosen for a refused one that was to take its place.
          if (picked) void upload(picked, rows[0]);
        }}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setRemoving(null);
        }}
        title={t("recordForm.sealedFile.removeTitle")}
        description={t("recordForm.file.removeNow", { name: removing?.originalName ?? t("recordForm.sealedFile.unnamed") })}
        confirmLabel={t("recordForm.sealedFile.removeConfirm")}
        destructive
        onConfirm={() => void remove()}
        isPending={deleting}
        pendingLabel={t("recordForm.sealedFile.removing")}
      />
    </FieldWrapper>
  );
}
