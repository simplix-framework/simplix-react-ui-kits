import { useEffect, useRef, useState, type RefObject } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { ActionBar, Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Flex, Text, getAttachmentTransport, saveBlob, savedFileName, useDialogMaximized } from "@simplix-react/ui";

import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { attachmentViewerFactStyle, attachmentViewerFactsStyle, attachmentViewerFrameStyle, attachmentViewerImageStyle, attachmentViewerStageStyle, attachmentViewerTitleStyle } from "./attachment-viewer.style";
import { PACKAGE_NAMESPACE } from "./locales";

/** Where one stored file of a record lives, by the framework's attachment address. */
export interface AttachmentAddress {
  /** The base of the record's attachment endpoints, such as `/api/v1/agreement/document`. */
  readonly basePath: string;
  /** The attachment group the file was stored under. */
  readonly group: string;
  /** The record the file belongs to. */
  readonly entityId: string;
  /** The file. */
  readonly attachmentId: string;
}

/** The address a stored file is downloaded from. */
export function attachmentDownloadPath({ basePath, group, entityId, attachmentId }: AttachmentAddress): string {
  return `${basePath}/${entityId}/attachment/${group}/${attachmentId}/download`;
}

/**
 * Reads a stored file through the transport the application registered, which carries the
 * reader's sign-in where an address in an image or a frame cannot.
 */
export function fetchAttachmentBlob(address: AttachmentAddress): Promise<Blob> {
  const transport = getAttachmentTransport();
  if (!transport.fetchBlob) return Promise.reject(new Error("No attachment transport is registered: call configureAttachmentTransport when the application starts."));
  return transport.fetchBlob(attachmentDownloadPath(address));
}

/** Props for {@link AttachmentViewerDialog}. */
export interface AttachmentViewerDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  /** Reads the file; the dialog chooses how to draw it from the type of what comes back. */
  readonly read: () => Promise<Blob>;
  /**
   * The name the file is saved under. Without it the file keeps the name its bytes were answered with
   * (`namedBlobOf` of the framework), and one that has none is named by its kind and type (`image.jpg`).
   */
  readonly downloadName?: string;
  /**
   * Whether the reader may save the file from here. Off, the save link is not drawn and a PDF is
   * framed without the browser's own toolbar. The bytes are in the browser either way.
   */
  readonly allowDownload?: boolean;
  /** Where the focus returns when the dialog closes, for an opener that is no dialog trigger. */
  readonly returnFocusTo?: RefObject<HTMLElement | null>;
  /** What is known of the file beside its name (its size, a picture's measure), drawn at the start of the footer as a label and a value each. */
  readonly facts?: readonly { readonly label: string; readonly value: string }[];
}

/** Whether {@link AttachmentViewerDialog} draws a file of this type, an image or a PDF, rather than say that it cannot. */
export function viewerDraws(type: string): boolean {
  return type.startsWith("image/") || type === "application/pdf";
}

/**
 * A stored file drawn in a dialog by what the browser can show: an image as an image, a PDF in a
 * frame, anything else as a sentence that points to the download.
 */
export function AttachmentViewerDialog({ open, onClose, returnFocusTo, ...body }: AttachmentViewerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent
        maximizable
        style={{ width: "92vw", maxWidth: "64rem" }}
        onCloseAutoFocus={
          returnFocusTo
            ? (event) => {
                const opener = returnFocusTo.current;
                if (!opener) return;
                event.preventDefault();
                opener.focus();
              }
            : undefined
        }
      >
        <ViewerBody open={open} onClose={onClose} {...body} />
      </DialogContent>
    </Dialog>
  );
}

/** The dialog's content, apart from the frame so it can read whether the frame is maximized. */
function ViewerBody({ open, onClose, title, read, downloadName, allowDownload, facts }: Omit<AttachmentViewerDialogProps, "returnFocusTo">) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const maximized = useDialogMaximized();
  const [shown, setShown] = useState<{ readonly url: string; readonly type: string; readonly blob: Blob } | "loading" | "failed">("loading");
  const reader = useRef(read);
  reader.current = read;

  useEffect(() => {
    if (!open) return;
    let url: string | undefined;
    let cancelled = false;
    setShown("loading");
    reader.current().then(
      (blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setShown({ url, type: blob.type, blob });
      },
      () => {
        if (!cancelled) setShown("failed");
      },
    );
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open]);

  const file = typeof shown === "object" ? shown : undefined;
  const image = file?.type.startsWith("image/");
  const pdf = file?.type === "application/pdf";
  return (
    <>
      <DialogHeader>
        <DialogTitle {...partAttributes(attachmentViewerTitleStyle, {})}>{title}</DialogTitle>
      </DialogHeader>
      <Flex align="center" justify="center" {...partAttributes(attachmentViewerStageStyle, { maximized })}>
        {shown === "loading" ? <Text tone="muted">{t("viewer.loading")}</Text> : null}
        {shown === "failed" ? <Text tone="muted">{t("viewer.failed")}</Text> : null}
        {file && image ? <img src={file.url} alt={title} {...slotAttributes(attachmentViewerImageStyle, {})} /> : null}
        {file && pdf ? <iframe src={allowDownload === false ? `${file.url}#toolbar=0` : file.url} title={title} {...slotAttributes(attachmentViewerFrameStyle, {})} /> : null}
        {file && !image && !pdf ? <Text tone="muted">{t("viewer.unsupported")}</Text> : null}
      </Flex>
      <DialogFooter>
        {facts && facts.length > 0 ? (
          <dl {...slotAttributes(attachmentViewerFactsStyle, {})}>
            {facts.map((fact) => (
              <div key={fact.label} {...slotAttributes(attachmentViewerFactStyle, {})}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {/* Download is the viewer's own action and leads; Close ends the bar. */}
        <ActionBar
          actions={
            file && allowDownload !== false
              ? [
                  {
                    key: "download",
                    label: t("viewer.download"),
                    onClick: () => saveBlob(file.blob, savedFileName(file.blob, downloadName)),
                  },
                ]
              : []
          }
          exit={{ label: t("viewer.close"), onClick: onClose }}
        />
      </DialogFooter>
    </>
  );
}

/** Props for {@link AttachmentViewerButton}. */
export interface AttachmentViewerButtonProps {
  readonly address: AttachmentAddress;
  /** The words of the button. */
  readonly label: string;
  /** The dialog's title. */
  readonly title: string;
  readonly downloadName?: string;
  readonly allowDownload?: boolean;
  /** What is known of the file beside its name, drawn at the start of the viewer's footer. */
  readonly facts?: AttachmentViewerDialogProps["facts"];
}

/** A button that opens a stored file of a record in {@link AttachmentViewerDialog}, read when it opens. */
export function AttachmentViewerButton({ address, label, title, downloadName, allowDownload, facts }: AttachmentViewerButtonProps) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={opener} type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <AttachmentViewerDialog open={open} onClose={() => setOpen(false)} title={title} read={() => fetchAttachmentBlob(address)} downloadName={downloadName} allowDownload={allowDownload} facts={facts} returnFocusTo={opener} />
    </>
  );
}
