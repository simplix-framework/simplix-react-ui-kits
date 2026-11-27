import { useEffect, useState } from "react";
import { ImageIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { Text, getAttachmentTransport } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import type { AttachmentAddress } from "./attachment-viewer";
import { attachmentThumbnailImageStyle, attachmentThumbnailNoteStyle, attachmentThumbnailStyle } from "./attachment-thumbnail.style";
import { PACKAGE_NAMESPACE } from "./locales";

/** The address the small picture of a stored file is read from. */
export function attachmentThumbnailPath({ basePath, group, entityId, attachmentId }: AttachmentAddress): string {
  return `${basePath}/${entityId}/attachment/${group}/${attachmentId}/thumbnail`;
}

/** Props for {@link AttachmentThumbnail}. */
export interface AttachmentThumbnailProps {
  readonly address: AttachmentAddress;
  /** The edge of the box: a row of a form or a list (`sm`), a record (`md`). */
  readonly size?: "sm" | "md";
  /** What the picture shows, for a reader who cannot see it; empty where the words beside it say it. */
  readonly alt?: string;
}

/**
 * A stored picture, drawn small. Its bytes are read through the transport the application
 * registered, which carries the reader's sign-in where an address in an image cannot, and shown
 * from an object address that is released when the picture changes or leaves. A picture that
 * cannot be read leaves a sentence in the box rather than an empty frame.
 */
export function AttachmentThumbnail({ address, size = "md", alt = "" }: AttachmentThumbnailProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const path = attachmentThumbnailPath(address);

  useEffect(() => {
    const transport = getAttachmentTransport();
    let objectUrl: string | null = null;
    let cancelled = false;
    setUrl(null);
    setFailed(false);
    if (!transport.fetchBlob) {
      setFailed(true);
      return;
    }
    transport.fetchBlob(path).then(
      (blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  return (
    <span {...partAttributes(attachmentThumbnailStyle, { size })}>
      {url ? (
        <img src={url} alt={alt} {...slotAttributes(attachmentThumbnailImageStyle, {})} />
      ) : failed ? (
        <span {...partAttributes(attachmentThumbnailNoteStyle, {})}>
          <Text as="span" size="caption" tone="muted">
            {t("thumbnail.unavailable")}
          </Text>
        </span>
      ) : (
        <ImageIcon aria-hidden />
      )}
    </span>
  );
}
