import { useRef, useState } from "react";
import { ImageUpIcon, XIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { Button, FieldWrapper, Flex } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { AttachmentThumbnail } from "../attachment/attachment-thumbnail";
import { PACKAGE_NAMESPACE } from "./locales";
import type { Common, FieldOf } from "./record-form-field-parts";
import { imageFileRefusal } from "./record-form-file";
import { useFieldBusy, uploadFailureText } from "./record-form-busy";
import { useRecordFileApi } from "./use-record-file-api";
import { imageInputStyle } from "./record-form.style";

/**
 * One picture kept with the record through its attachment endpoints. The picture is uploaded when
 * it is picked and the field's value is its id, so the form's request names the picture and never
 * carries it. Taking it away clears the id and leaves the stored file, which a saved record may
 * still show; a file nothing else may keep is the `file` kind's, whose removal deletes it.
 */
export function ImageField({ field, common, value, onChange }: { readonly field: FieldOf<"image">; readonly common: Common; readonly value: string; readonly onChange: (next: string) => void }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const { basePath, group, entityId, tempEntityId } = field.source;
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const api = useRecordFileApi(field.source);
  const owner = entityId ?? `TEMP_${tempEntityId}`;
  // The form holds its save while the picture is on its way: saved now, the record would not name it.
  useFieldBusy(field.key, uploading);

  const upload = (picked: File) => {
    const refusal = imageFileRefusal(picked, field.accept);
    if (refusal) {
      setRefused(t(`recordForm.image.${refusal}`));
      return;
    }
    setUploading(true);
    setRefused(null);
    api.upload(picked).then(
      (record) => {
        setUploading(false);
        onChange(record.attachmentId ?? "");
      },
      (reason: unknown) => {
        setUploading(false);
        setRefused(uploadFailureText(reason, t("recordForm.image.uploadFailed")));
      },
    );
  };

  return (
    <FieldWrapper {...common} error={common.error ?? refused ?? undefined}>
      <Flex gap="sm" align="center">
        {value ? (
          <>
            <AttachmentThumbnail address={{ basePath, group, entityId: owner, attachmentId: value }} size="sm" />
            <Button type="button" size="icon-sm" variant="ghost" disabled={Boolean(common.disabled)} aria-label={t("recordForm.image.remove")} onClick={() => onChange("")}>
              <XIcon />
            </Button>
          </>
        ) : (
          <Button type="button" size="sm" variant="outline" disabled={Boolean(common.disabled) || uploading} onClick={() => input.current?.click()}>
            <ImageUpIcon />
            {uploading ? t("recordForm.image.uploading") : t("recordForm.image.choose")}
          </Button>
        )}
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
      </Flex>
    </FieldWrapper>
  );
}
