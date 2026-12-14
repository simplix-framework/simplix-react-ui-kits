import { useEffect, useRef, useState } from "react";
import { FileTextIcon, ImageIcon, Trash2Icon, UploadIcon, XIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { Button, ConfirmDialog, FieldWrapper, Flex, Stack, Text, formatBytes, type AttachmentRecord } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import type { Common, FieldOf } from "./record-form-field-parts";
import { fileTypeNames, heldAfterDelete, imageFileRefusal, offersUpload, sealedFieldError, sealedHeldId, sealedViewableId } from "./record-form-file";
import { useFieldBusy, uploadFailureText } from "./record-form-busy";
import { useRecordFileApi } from "./use-record-file-api";
import { imageInputStyle, sealedFileNameStyle, sealedFileRowStyle } from "./record-form.style";

/** What an error carries as its sentence, or the sentence given; for a read or a removal, where the server's word is the reason. */
function sentenceOf(cause: unknown, otherwise: string): string {
  return cause instanceof Error && cause.message.trim() ? cause.message : otherwise;
}

/**
 * One file the server encrypts as it stores it and issues no address for (an ID document). The
 * field draws the file's name and size and nothing of its content: no thumbnail, no preview and no
 * download. The file is uploaded when picked and deleted at once when removed, and the field's
 * value is its id. The original is opened only by the screen, through `onView`, and only for the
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
  const [message, setMessage] = useState("");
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
        setMessage(sentenceOf(cause, t("recordForm.sealedFile.listFailed")));
        setState("failed");
      },
    );
    return () => {
      cancelled = true;
    };
    // Read once for the record: the id is the one the form opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, entityId]);

  // What the server refuses after a message of the field's own is the newer word; a failed read
  // stays, because it alone explains why no upload is offered.
  const refused = common.error;
  useEffect(() => {
    if (refused && state !== "failed") setMessage("");
    // Keyed on the server's refusal alone: a later message of the field's own is not cleared by it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refused]);

  // The form holds its save while the file is on its way: saved now, the record would not name it.
  useFieldBusy(field.key, uploading !== null);
  // An upload still running when the field goes away is stopped with it.
  useEffect(() => () => uploading?.controller.abort(), [uploading]);

  const upload = async (picked: File) => {
    const refusal = imageFileRefusal(picked, field.accept);
    if (refusal) {
      setMessage(t(`recordForm.sealedFile.${refusal}`));
      return;
    }
    const controller = new AbortController();
    setMessage("");
    setUploading({ name: picked.name, controller });
    try {
      const record = await api.upload(picked, undefined, controller.signal);
      setRows((current) => [record, ...current]);
      if (record.attachmentId) tell(record.attachmentId);
    } catch (cause) {
      if (!controller.signal.aborted) setMessage(uploadFailureText(cause, t("recordForm.sealedFile.uploadFailed")));
    } finally {
      setUploading(null);
    }
  };

  const remove = async () => {
    const target = removing;
    if (!target?.attachmentId) return;
    setDeleting(true);
    try {
      await api.delete(target.attachmentId);
      const remaining = rows.filter((row) => row.attachmentId !== target.attachmentId);
      setRows(remaining);
      if (viewable === target.attachmentId) setViewable(null);
      tell(heldAfterDelete(held.current, target.attachmentId, remaining));
      setMessage("");
    } catch (cause) {
      setMessage(sentenceOf(cause, t("recordForm.sealedFile.removeFailed")));
    } finally {
      setDeleting(false);
      setRemoving(null);
    }
  };

  if (state === "loading") return null;
  const disabled = Boolean(common.disabled);
  const { onView } = field;
  return (
    <FieldWrapper {...common} error={sealedFieldError(message, refused, state === "failed")}>
      <Stack gap="xs">
        {rows.map((row) => (
          <Flex key={row.attachmentId} align="center" gap="sm" {...partAttributes(sealedFileRowStyle, {})}>
            {String(row.mimeType ?? "").startsWith("image/") ? <ImageIcon aria-hidden /> : <FileTextIcon aria-hidden />}
            <Text as="span" size="sm" {...slotAttributes(sealedFileNameStyle, {})}>
              {row.originalName ?? t("recordForm.sealedFile.unnamed")}
            </Text>
            {row.fileSize != null ? (
              <Text as="span" size="caption" tone="muted">
                {formatBytes(row.fileSize)}
              </Text>
            ) : null}
            {onView && row.attachmentId && row.attachmentId === viewable ? (
              <Button type="button" size="xs" variant="outline" onClick={() => onView(row.attachmentId ?? "")}>
                {field.viewLabel ?? t("recordForm.sealedFile.view")}
              </Button>
            ) : null}
            <Button type="button" size="icon-xs" variant="ghost" disabled={disabled} aria-label={t("recordForm.sealedFile.remove", { name: row.originalName ?? "" })} onClick={() => setRemoving(row)}>
              <Trash2Icon />
            </Button>
          </Flex>
        ))}
        {uploading ? (
          <Flex align="center" gap="sm" {...partAttributes(sealedFileRowStyle, {})}>
            <FileTextIcon aria-hidden />
            <Text as="span" size="sm" {...slotAttributes(sealedFileNameStyle, {})}>
              {uploading.name}
            </Text>
            <Text as="span" size="caption" tone="muted" aria-live="polite">
              {t("recordForm.sealedFile.uploading")}
            </Text>
            <Button type="button" size="xs" variant="ghost" onClick={() => uploading.controller.abort()}>
              <XIcon />
              {t("recordForm.sealedFile.cancel")}
            </Button>
          </Flex>
        ) : null}
        {offersUpload(state, rows.length + (uploading ? 1 : 0)) ? (
          <Flex align="center" gap="sm" wrap>
            <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => input.current?.click()}>
              <UploadIcon />
              {t("recordForm.chooseFile")}
            </Button>
            <Text as="span" size="caption" tone="muted">
              {t("recordForm.sealedFile.takes", { types: fileTypeNames(field.accept.mimeTypes).join(" · "), size: formatBytes(field.accept.maxFileSize) })}
            </Text>
          </Flex>
        ) : null}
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
          if (picked) void upload(picked);
        }}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setRemoving(null);
        }}
        title={t("recordForm.sealedFile.removeTitle")}
        description={t("recordForm.sealedFile.removeMessage")}
        confirmLabel={t("recordForm.sealedFile.removeConfirm")}
        destructive
        onConfirm={() => void remove()}
        isPending={deleting}
        pendingLabel={t("recordForm.sealedFile.removing")}
      />
    </FieldWrapper>
  );
}
