import { useEffect, useState } from "react";
import { useLocale, useTranslation } from "@simplix-react/i18n/react";
import { formatBytes, shownDescription } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { fetchAttachmentFacts, type AttachmentFacts } from "./attachment-facts";
import { attachmentFileCaptionStyle, attachmentFileFactsStyle, attachmentFileNameStyle, attachmentFileStyle } from "./attachment-file.style";
import { AttachmentViewerButton, type AttachmentViewerButtonProps } from "./attachment-viewer";
import { PACKAGE_NAMESPACE } from "./locales";

/** Props for {@link AttachmentFile}. */
export interface AttachmentFileProps extends Omit<AttachmentViewerButtonProps, "facts"> {
  /**
   * Off for a file whose group has no list read, or whose name must not be shown: the button is
   * drawn alone and nothing is read until it is pressed.
   */
  readonly facts?: boolean;
}

/** Reads what is known of a stored file once, when it is drawn; nothing while it is read and when the read fails. */
function useAttachmentFacts(address: AttachmentFileProps["address"], enabled: boolean): AttachmentFacts | undefined {
  const { basePath, group, entityId, attachmentId } = address;
  const [facts, setFacts] = useState<AttachmentFacts | undefined>(undefined);
  useEffect(() => {
    setFacts(undefined);
    if (!enabled) return;
    let cancelled = false;
    fetchAttachmentFacts({ basePath, group, entityId, attachmentId }).then(
      (read) => {
        if (!cancelled) setFacts(read);
      },
      // A reader who may open the file and not list its group still gets the button.
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [basePath, group, entityId, attachmentId, enabled]);
  return facts;
}

/**
 * A stored file of a record as the record states it: the button that opens the file in the viewer
 * and, beside it, the name the file was stored under over its size and its description, so a reader
 * knows which file it is before opening it. The facts are read from the list of the file's group
 * when the value is drawn. The description is the one of the reader's language, else of the first
 * language the file is described in. While the facts are read, and when they cannot be, the button
 * stands alone. The viewer states the size, and saves the file under its stored name when the
 * caller names none.
 */
export function AttachmentFile({ address, facts: reads = true, downloadName, ...button }: AttachmentFileProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const locale = useLocale();
  const facts = useAttachmentFacts(address, reads);
  const size = facts?.sizeBytes != null ? formatBytes(facts.sizeBytes) : undefined;
  const description = shownDescription(facts?.descriptionI18n, locale, locale);
  const caption = [size, description].filter((one): one is string => one !== undefined).join(" · ");
  const opener = (
    <AttachmentViewerButton address={address} downloadName={downloadName ?? facts?.name} facts={size ? [{ label: t("viewer.size"), value: size }] : undefined} {...button} />
  );
  if (!facts || (!facts.name && caption === "")) return opener;
  return (
    <div {...slotAttributes(attachmentFileStyle, {})}>
      {opener}
      <div {...slotAttributes(attachmentFileFactsStyle, {})}>
        {facts.name ? (
          <span title={facts.name} {...slotAttributes(attachmentFileNameStyle, {})}>
            {facts.name}
          </span>
        ) : null}
        {caption === "" ? null : (
          <span title={description} {...slotAttributes(attachmentFileCaptionStyle, {})}>
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
