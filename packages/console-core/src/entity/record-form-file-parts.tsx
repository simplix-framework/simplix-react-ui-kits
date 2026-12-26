import { useState, type DragEvent, type ReactNode, type RefObject } from "react";
import { LoaderCircleIcon, UploadIcon } from "lucide-react";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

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
