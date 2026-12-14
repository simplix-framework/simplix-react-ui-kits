import { useEffect, useState } from "react";
import { ImageIcon, ImageOffIcon } from "lucide-react";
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

/** The box of a small picture: the mark of a file row (`xs`), a row of a form or a list (`sm`), a record (`md`), or a picture that is itself the record's evidence, such as a captured signature (`lg`). */
export type ThumbnailSize = "xs" | "sm" | "md" | "lg";

/** Props for {@link AttachmentThumbnail}. */
export interface AttachmentThumbnailProps {
  readonly address: AttachmentAddress;
  /** The edge of the box. */
  readonly size?: ThumbnailSize;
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
      ) : failed && size === "xs" ? (
        <ImageOffIcon role="img" aria-label={t("thumbnail.unavailable")} />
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

/** Props for {@link PictureThumbnail}. */
export interface PictureThumbnailProps {
  /** An address the browser reads by itself: one the server issued for this reader, good for a short while. */
  readonly src: string;
  readonly size?: ThumbnailSize;
  /** What the picture shows, for a reader who cannot see it; empty where the words beside it say it. */
  readonly alt?: string;
}

/**
 * A picture the server hands an address for (a captured signature behind a short-lived link),
 * drawn in the same box a stored picture is. An address that no longer answers leaves the same
 * sentence in the box.
 */
export function PictureThumbnail({ src, size = "md", alt = "" }: PictureThumbnailProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <span {...partAttributes(attachmentThumbnailStyle, { size })}>
      {failed ? (
        <span {...partAttributes(attachmentThumbnailNoteStyle, {})}>
          <Text as="span" size="caption" tone="muted">
            {t("thumbnail.unavailable")}
          </Text>
        </span>
      ) : (
        <img src={src} alt={alt} onError={() => setFailed(true)} {...slotAttributes(attachmentThumbnailImageStyle, {})} />
      )}
    </span>
  );
}
