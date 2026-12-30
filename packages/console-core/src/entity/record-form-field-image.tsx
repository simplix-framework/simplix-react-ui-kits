import { useEffect, useRef, useState } from "react";
import { DownloadIcon, EyeIcon, XIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { ConfirmDialog, FieldWrapper, Stack, formatBytes, saveBlob, savedFileName, type AttachmentRecord } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { AttachmentThumbnail, PictureThumbnail } from "../attachment/attachment-thumbnail";
import { AttachmentViewerDialog, fetchAttachmentBlob } from "../attachment/attachment-viewer";
import { PACKAGE_NAMESPACE } from "./locales";
import type { Common, FieldOf } from "./record-form-field-parts";
import { fileMark, fileTypeNames, imageFileRefusal, pictureByNameAlone, refusedOf } from "./record-form-file";
import { FailedUploadActions, FileAction, FileDrop, FileRow, FileTile, HeldRemoval, type FailedUpload } from "./record-form-file-parts";
import { useFieldBusy, useFieldFailed, useFieldHeld, uploadRefusesFile } from "./record-form-busy";
import { useFileMessage } from "./use-file-message";
import { useRecordFileApi } from "./use-record-file-api";
import { imageInputStyle } from "./record-form.style";

/** The facts of a file in one line: its ending, its size and, for a picture whose measure is known, its width and height. */
function factsOf(name: string | undefined, record: Pick<AttachmentRecord, "mimeType" | "fileSize" | "width" | "height"> | { readonly mimeType?: string; readonly fileSize?: number; readonly width?: number; readonly height?: number }): string {
  const facts = [fileMark(name, record.mimeType ?? undefined).ending];
  if (record.fileSize != null) facts.push(formatBytes(record.fileSize));
  if (record.width && record.height) facts.push(`${record.width} × ${record.height}`);
  return facts.join(" · ");
}

/** The lists being read now, by the group they are of: a form with a picture on each of its rows reads its group once. */
const listsOnTheWay = new Map<string, Promise<AttachmentRecord[]>>();

/** The files the server lists for a group; a read already on its way answers every field that asks meanwhile. */
function readGroup(key: string, list: () => Promise<AttachmentRecord[]>): Promise<AttachmentRecord[]> {
  const running = listsOnTheWay.get(key);
  if (running) return running;
  const read = list().finally(() => listsOnTheWay.delete(key));
  listsOnTheWay.set(key, read);
  return read;
}

/**
 * One picture kept with the record through its attachment endpoints. The picture is uploaded when
 * it is picked or dropped and the field's value is its id, so the form's request names the picture
 * and never carries it. The stored picture is drawn small with its name and facts, which the server's
 * list of the group gives for a picture the record brought (a list that cannot be read leaves it a
 * registered picture without them), opened large in place and saved from its row. An upload on its way can be
 * stopped, and one that failed stays as a row to send again, or to choose another for where the server
 * refused it; a file the field refuses before it is sent stays the same way, and either holds the save until
 * the reader chose another or cleared the row. Taking away the picture the saved record named when the form opened only clears the id,
 * and the save removes it, which the field says with the way back; a picture uploaded
 * in this edit is deleted at once, after a confirmation.
 */
export function ImageField({ field, common, value, onChange }: { readonly field: FieldOf<"image">; readonly common: Common; readonly value: string; readonly onChange: (next: string) => void }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const { basePath, group, entityId, tempEntityId } = field.source;
  const input = useRef<HTMLInputElement>(null);
  const viewOpener = useRef<HTMLButtonElement>(null);
  const [uploading, setUploading] = useState<{ readonly file: File; readonly controller: AbortController } | null>(null);
  const [failed, setFailed] = useState<FailedUpload | null>(null);
  // The picture the record brought, once this edit took it out or put another in its place.
  const [held, setHeld] = useState<{ readonly id: string; readonly name: string } | null>(null);
  const { message, say, ask } = useFileMessage();
  // What the upload answered, for the picture the field uploaded itself.
  const [stored, setStored] = useState<AttachmentRecord | null>(null);
  // The picked file of the picture the field uploaded itself, drawn from the reader's own copy: the
  // server makes a picture's thumbnail only once the record's save puts it in use.
  const [local, setLocal] = useState<{ readonly attachmentId: string; readonly url: string } | null>(null);
  useEffect(() => () => {
    if (local) URL.revokeObjectURL(local.url);
  }, [local]);
  const [viewing, setViewing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const api = useRecordFileApi(field.source);
  const known = stored && stored.attachmentId === value ? stored : null;
  // What the server lists for the picture the record brought: its name, its type and its size.
  const [brought, setBrought] = useState<AttachmentRecord | null>(null);
  const asked = Boolean(value) && entityId !== undefined && known === null;
  useEffect(() => {
    if (!asked || !entityId) return;
    let left = false;
    readGroup([basePath, group, entityId].join("|"), () => api.list()).then(
      (listed) => {
        if (!left) setBrought(listed.find((one) => one.attachmentId === value) ?? null);
      },
      () => undefined,
    );
    return () => {
      left = true;
    };
  }, [api, asked, basePath, entityId, group, value]);
  const owner = entityId ?? `TEMP_${tempEntityId}`;
  // The form holds its save while the picture is on its way: saved now, the record would not name it.
  useFieldBusy(field.key, uploading !== null);
  useFieldFailed(field.key, failed !== null);
  useFieldHeld(field.key, held !== null && held.id !== value);
  // An upload still running when the field goes away is stopped with it.
  useEffect(() => () => uploading?.controller.abort(), [uploading]);

  // What the field takes, for a refusal to say again.
  const limits = { types: fileTypeNames(field.accept.mimeTypes).join(" · "), size: formatBytes(field.accept.maxFileSize) };
  const upload = (picked: File) => {
    // A file refused here stands in the field as one the server refused does: the reader gave it to the record, and a save
    // sent past it would write the record without a word of it.
    const refuse = (reason: string) => {
      setFailed({ file: picked, refused: true });
      say(refusedOf(picked, reason));
    };
    const refusal = imageFileRefusal(picked, field.accept);
    if (refusal) {
      refuse(refusal === "wrongType" && field.accept.typeRefusal ? field.accept.typeRefusal : t(`recordForm.image.${refusal}`, limits));
      return;
    }
    const controller = new AbortController();
    setUploading({ file: picked, controller });
    setFailed(null);
    say("");
    const told = ask(t("recordForm.image.uploadFailed"));
    const send = async () => {
      const byNameAlone = await pictureByNameAlone(picked);
      if (controller.signal.aborted) throw new DOMException("The upload was stopped.", "AbortError");
      return byNameAlone ? undefined : api.upload(picked, undefined, controller.signal);
    };
    send().then(
      (record) => {
        setUploading(null);
        if (!record) {
          refuse(t("recordForm.file.notPicture", limits));
          return;
        }
        // A picture uploaded in this edit and replaced by this one belongs to no record: nothing else would delete it.
        if (known?.attachmentId) void api.delete(known.attachmentId).catch(() => undefined);
        if (value && !known) setHeld({ id: value, name });
        setStored(record);
        setLocal({ attachmentId: record.attachmentId ?? "", url: URL.createObjectURL(picked) });
        onChange(record.attachmentId ?? "");
      },
      (reason: unknown) => {
        setUploading(null);
        if (controller.signal.aborted) return;
        setFailed({ file: picked, refused: uploadRefusesFile(reason) });
        told(reason);
      },
    );
  };

  const disabled = Boolean(common.disabled);
  const taking = disabled ? undefined : { onPick: upload, onSeveral: () => say(t("recordForm.file.oneAtATime")) };
  // The picture as the reader knows it, whether this edit uploaded it or the record brought it.
  const record = known ?? (brought && brought.attachmentId === value ? brought : null);
  const name = record?.originalName ?? t("recordForm.image.stored");
  const address = { basePath, group, entityId: owner, attachmentId: value };
  const viewFacts = record
    ? [
        ...(record.fileSize != null ? [{ label: t("recordForm.file.size"), value: formatBytes(record.fileSize) }] : []),
        ...(record.width && record.height ? [{ label: t("recordForm.file.dimension"), value: `${record.width} × ${record.height}` }] : []),
      ]
    : undefined;
  // The picture the saved record named when the form opened is removed by the save, which commits
  // the value; one uploaded in this edit (the field's own `stored`) belongs to no saved record and
  // is deleted now, after a confirmation.
  const requestRemove = () => {
    if (known) {
      setConfirming(true);
      return;
    }
    setHeld({ id: value, name });
    onChange("");
  };
  const remove = async () => {
    if (!known?.attachmentId) return;
    setDeleting(true);
    const told = ask(t("recordForm.sealedFile.removeFailed"));
    try {
      await api.delete(known.attachmentId);
      setStored(null);
      say("");
      onChange("");
    } catch (reason: unknown) {
      told(reason);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };
  const save = () => {
    const told = ask(t("recordForm.file.downloadFailed"));
    fetchAttachmentBlob(address).then(
      (blob) => saveBlob(blob, savedFileName(blob, record?.originalName)),
      (reason: unknown) => void told(reason),
    );
  };

  return (
    // While a picture stands here that could not be uploaded, the reason says more than the form's own word that it did not.
    <FieldWrapper {...common} error={(failed ? message : "") || common.error || message || undefined}>
      <Stack gap="xs">
        {value ? (
          <FileRow mark={local && local.attachmentId === value ? <PictureThumbnail src={local.url} size="xs" /> : <AttachmentThumbnail address={address} size="xs" />} name={name} caption={record ? factsOf(record.originalName ?? undefined, record) : t("recordForm.image.kind")} taking={uploading ? undefined : taking}>
            <FileAction buttonRef={viewOpener} name={t("recordForm.file.preview")} icon={<EyeIcon />} onClick={() => setViewing(true)} />
            <FileAction name={t("recordForm.file.download")} icon={<DownloadIcon />} onClick={save} />
            <FileAction name={t("recordForm.image.remove")} icon={<XIcon />} disabled={disabled} onClick={requestRemove} />
          </FileRow>
        ) : null}
        {uploading ? (
          <FileRow state="uploading" mark={<FileTile hue="violet">{fileMark(uploading.file.name, uploading.file.type).ending}</FileTile>} name={uploading.file.name} caption={t("recordForm.file.uploading")}>
            <FileAction name={t("recordForm.file.cancel")} icon={<XIcon />} onClick={() => uploading.controller.abort()} />
          </FileRow>
        ) : null}
        {failed && !uploading ? (
          <FileRow state="failed" mark={<FileTile hue="violet">{fileMark(failed.file.name, failed.file.type).ending}</FileTile>} name={failed.file.name} caption={t("recordForm.file.failed")} taking={taking}>
            <FailedUploadActions
              failed={failed}
              disabled={disabled}
              onRetry={() => upload(failed.file)}
              onChoose={() => input.current?.click()}
              onDismiss={() => {
                setFailed(null);
                say("");
              }}
            />
          </FileRow>
        ) : null}
        {!value && !uploading && !failed ? (
          <FileDrop name={t("recordForm.file.upload")} takes={t("recordForm.file.takes", limits)} disabled={disabled} taking={{ onPick: upload, onSeveral: () => say(t("recordForm.file.oneAtATime")) }} onOpen={() => input.current?.click()} />
        ) : null}
        {held && held.id !== value ? <HeldRemoval name={held.name} onRestore={value || uploading || disabled ? undefined : () => onChange(held.id)} /> : null}
      </Stack>
      <input
        ref={input}
        type="file"
        accept={field.accept.mimeTypes.join(",")}
        {...slotAttributes(imageInputStyle, {})}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          // The same picture picked again after a removal has to be told again.
          event.target.value = "";
          if (picked) upload(picked);
        }}
      />
      {value ? <AttachmentViewerDialog open={viewing} onClose={() => setViewing(false)} title={name} read={() => fetchAttachmentBlob(address)} downloadName={record?.originalName ?? undefined} allowDownload returnFocusTo={viewOpener} facts={viewFacts} /> : null}
      <ConfirmDialog
        open={confirming}
        onOpenChange={(open) => {
          if (!open && !deleting) setConfirming(false);
        }}
        title={t("recordForm.sealedFile.removeTitle")}
        description={t("recordForm.file.removeNow", { name })}
        confirmLabel={t("recordForm.sealedFile.removeConfirm")}
        destructive
        onConfirm={() => void remove()}
        isPending={deleting}
        pendingLabel={t("recordForm.sealedFile.removing")}
      />
    </FieldWrapper>
  );
}
