import { useRef, useState, type DragEvent, type ReactNode, type RefObject } from "react";
import { EyeIcon, FileUpIcon, LoaderCircleIcon, RotateCwIcon, UploadIcon, XIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { Button, Flex, Text, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, formatBytes } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { AttachmentViewerDialog, viewerDraws } from "../attachment/attachment-viewer";
import { PACKAGE_NAMESPACE } from "./locales";
import type { FileHue } from "./record-form-file";
import { fileBarFillStyle, fileBarStyle, fileCaptionStyle, fileDropStyle, fileNameStyle, filePickStyle, fileRetryStyle, fileRowBodyStyle, fileRowStyle, fileSpinStyle, fileTileStyle } from "./record-form.style";

/**
 * One thing done to a file, drawn as its icon alone. The name is what a screen reader says and
 * what a pointer resting on the control is shown. The control brings its own tooltip scope, since
 * a form is also drawn where no shell provides one.
 */
export function FileAction({ name, icon, onClick, disabled, tone, buttonRef }: { readonly name: string; readonly icon: ReactNode; readonly onClick: () => void; readonly disabled?: boolean; readonly tone?: "destructive"; readonly buttonRef?: RefObject<HTMLButtonElement | null> }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button ref={buttonRef} type="button" size="icon-sm" variant="outline" disabled={disabled} aria-label={name} onClick={onClick} {...(tone === "destructive" ? partAttributes(fileRetryStyle, {}) : {})}>
            {icon}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{name}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** A file that could not be uploaded, and whether the server refused the file itself. */
export interface FailedUpload {
  readonly file: File;
  readonly refused: boolean;
}

/**
 * What is done about a file that could not be uploaded: it is sent again, or another is chosen where
 * the server refused this one, which it would refuse again. It is cleared without a question, since
 * it is nowhere but in its row. What the row offers besides (`children`) stands after the first, which
 * a refused save puts the focus on.
 */
export function FailedUploadActions({ failed, disabled, onRetry, onChoose, onDismiss, children }: { readonly failed: FailedUpload; readonly disabled?: boolean; readonly onRetry: () => void; readonly onChoose: () => void; readonly onDismiss: () => void; readonly children?: ReactNode }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  return (
    <>
      {failed.refused ? (
        <FileAction tone="destructive" name={t("recordForm.file.replace")} icon={<FileUpIcon />} disabled={disabled} onClick={onChoose} />
      ) : (
        <FileAction tone="destructive" name={t("recordForm.file.retry")} icon={<RotateCwIcon />} disabled={disabled} onClick={onRetry} />
      )}
      {children}
      <FileAction name={t("recordForm.file.dismiss")} icon={<XIcon />} onClick={onDismiss} />
    </>
  );
}

/**
 * The line of a stored file taken out of the field or replaced in it: the form's save deletes it.
 * Its way back (`onRestore`) is offered while the field holds no other file in the place.
 */
export function HeldRemoval({ name, onRestore }: { readonly name: string; readonly onRestore?: () => void }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  return (
    <Flex gap="xs" align="center" wrap role="status">
      <Text size="caption" tone="muted" className="min-w-0 break-words">
        {t("recordForm.file.held", { name })}
      </Text>
      {onRestore ? (
        <Button type="button" size="xs" variant="outline" onClick={onRestore}>
          {t("recordForm.file.restore")}
        </Button>
      ) : null}
    </Flex>
  );
}

/**
 * The look at a file the reader picked in this edit, drawn from the reader's own copy: the server is
 * asked for nothing, so nothing is recorded as read, and the copy's address lives as long as the
 * dialog is open. Nothing for a file the viewer cannot draw.
 */
export function PickedFilePreview({ file }: { readonly file: File }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  if (!viewerDraws(file.type)) return null;
  return (
    <>
      <FileAction buttonRef={opener} name={t("recordForm.file.preview")} icon={<EyeIcon />} onClick={() => setOpen(true)} />
      <AttachmentViewerDialog open={open} onClose={() => setOpen(false)} title={file.name} read={() => Promise.resolve(file)} allowDownload={false} facts={[{ label: t("recordForm.file.size"), value: formatBytes(file.size) }]} returnFocusTo={opener} />
    </>
  );
}

/** What a file field does with files dropped on it. */
export interface FileTaking {
  /** Takes the one file dropped. */
  readonly onPick: (file: File) => void;
  /** Answers a drop of several files, of which a field of one file takes none. */
  readonly onSeveral: () => void;
}

/**
 * The drag of files over a part of a file field. The part takes a drop even where it does nothing with it (a field that
 * is closed, a file on its way): left alone, the browser opens the dropped file in the form's place or in a new tab.
 */
function useFileDrag(taking: FileTaking | undefined) {
  const [dragging, setDragging] = useState(false);
  const handlers = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      if (taking) setDragging(true);
      else event.dataTransfer.dropEffect = "none";
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      const [dropped, ...more] = Array.from(event.dataTransfer.files);
      if (!taking || !dropped) return;
      if (more.length > 0) taking.onSeveral();
      else taking.onPick(dropped);
    },
  };
  return { dragging: taking !== undefined && dragging, handlers };
}

/** The mark of a file that is no picture: its ending, or an icon where the field shows none (a sealed file). */
export function FileTile({ hue, children }: { readonly hue: FileHue; readonly children: ReactNode }) {
  return (
    <span aria-hidden {...slotAttributes(fileTileStyle, { hue })}>
      {children}
    </span>
  );
}

/**
 * One file of a file field: its mark, its name over its facts, and its controls. An upload in
 * progress turns a mark beside the name and moves a bar along the row's lower edge, so the row keeps
 * its height; a failed one takes the
 * destructive tone, and its first control sends the file again (`data-status`, as the framework's row
 * carries it, by which the form finds it). A file dropped on the row takes the place of the row's own (`taking`); a
 * row that takes none answers the drop with nothing.
 */
export function FileRow({ state = "stored", mark, name, caption, taking, children }: { readonly state?: "stored" | "uploading" | "failed"; readonly mark: ReactNode; readonly name: string; readonly caption: string; readonly taking?: FileTaking; readonly children?: ReactNode }) {
  const { dragging, handlers } = useFileDrag(taking);
  return (
    <div data-status={state === "failed" ? "error" : undefined} {...slotAttributes(fileRowStyle, { state, dragging })} {...handlers}>
      {mark}
      <div {...slotAttributes(fileRowBodyStyle, {})}>
        <span title={name} {...slotAttributes(fileNameStyle, {})}>
          {name}
        </span>
        <span aria-live={state === "stored" ? undefined : "polite"} {...slotAttributes(fileCaptionStyle, { tone: state === "failed" ? "failed" : state === "uploading" ? "upload" : "muted" })}>
          {caption}
        </span>
      </div>
      {state === "uploading" ? (
        <div role="progressbar" aria-label={caption} {...slotAttributes(fileBarStyle, {})}>
          <div {...slotAttributes(fileBarFillStyle, {})} />
        </div>
      ) : null}
      {state === "uploading" ? <LoaderCircleIcon aria-hidden {...slotAttributes(fileSpinStyle, {})} /> : null}
      {children}
    </div>
  );
}

/**
 * Where a file is picked: the picking control, its name and what the field takes. A file dropped
 * on the ground is taken as one picked.
 */
export function FileDrop({ name, takes, disabled, taking, onOpen }: { readonly name: string; readonly takes: string; readonly disabled?: boolean; readonly taking: FileTaking; readonly onOpen: () => void }) {
  const { dragging, handlers } = useFileDrag(disabled ? undefined : taking);
  return (
    <div {...slotAttributes(fileDropStyle, { dragging })} {...handlers}>
      <Button type="button" size="icon-sm" variant="outline" disabled={disabled} aria-label={name} onClick={onOpen} {...partAttributes(filePickStyle, {})}>
        <UploadIcon />
      </Button>
      <div {...slotAttributes(fileRowBodyStyle, {})}>
        <span {...slotAttributes(fileNameStyle, {})}>{name}</span>
        <span {...slotAttributes(fileCaptionStyle, { tone: "muted" })}>{takes}</span>
      </div>
    </div>
  );
}
