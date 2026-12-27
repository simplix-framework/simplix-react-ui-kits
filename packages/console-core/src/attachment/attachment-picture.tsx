import { useRef, useState } from "react";
import { ZoomInIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { slotAttributes } from "@simplix-react/ui/design";

import { attachmentPictureMarkStyle, attachmentPictureStyle } from "./attachment-picture.style";
import { AttachmentThumbnail, type AttachmentThumbnailProps } from "./attachment-thumbnail";
import { AttachmentViewerDialog, fetchAttachmentBlob } from "./attachment-viewer";
import { PACKAGE_NAMESPACE } from "./locales";

/** Props for {@link AttachmentPicture}. */
export interface AttachmentPictureProps extends Omit<AttachmentThumbnailProps, "alt"> {
  /** What the picture is (「문항 이미지」): the button is named by it, and it titles the viewer. */
  readonly title: string;
}

/**
 * A stored picture drawn small, which opens whole in {@link AttachmentViewerDialog} when it is
 * pressed: a picture whose detail is what the reader came to check is too small to read in its box.
 * The full picture is read when it opens, and may be saved from there.
 */
export function AttachmentPicture({ address, size, title }: AttachmentPictureProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const name = t("thumbnail.enlarge", { name: title });
  return (
    <>
      <button ref={opener} type="button" aria-label={name} title={name} onClick={() => setOpen(true)} {...slotAttributes(attachmentPictureStyle, {})}>
        <AttachmentThumbnail address={address} size={size} />
        <span aria-hidden {...slotAttributes(attachmentPictureMarkStyle, {})}>
          <ZoomInIcon />
        </span>
      </button>
      <AttachmentViewerDialog open={open} onClose={() => setOpen(false)} title={title} read={() => fetchAttachmentBlob(address)} returnFocusTo={opener} />
    </>
  );
}
