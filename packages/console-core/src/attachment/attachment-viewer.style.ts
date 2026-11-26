import { defineSlotStyle } from "@simplix-react/ui/design";

/** The viewer's title: one line, clear of the maximize and close buttons the dialog draws in its corner. */
export const attachmentViewerTitleStyle = defineSlotStyle({
  slot: "console-attachment-viewer-title",
  as: "part",
  base: "truncate pr-16",
  variants: {},
  defaultVariants: {},
});

/** The room the file is drawn in: a fixed share of the window, or the whole frame once the dialog is maximized. */
export const attachmentViewerStageStyle = defineSlotStyle({
  slot: "console-attachment-viewer-stage",
  as: "part",
  base: "w-full overflow-auto",
  variants: {
    maximized: { true: "min-h-0 flex-1", false: "h-[76vh]" },
  },
  defaultVariants: { maximized: false },
});

/** A picture, fitted inside the room without cropping. */
export const attachmentViewerImageStyle = defineSlotStyle({
  slot: "console-attachment-viewer-image",
  base: "max-h-full max-w-full object-contain",
  variants: {},
  defaultVariants: {},
});

/** The frame a PDF is read in, which fills the room. */
export const attachmentViewerFrameStyle = defineSlotStyle({
  slot: "console-attachment-viewer-frame",
  base: "h-full w-full rounded border-0",
  variants: {},
  defaultVariants: {},
});
