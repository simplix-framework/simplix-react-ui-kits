import { defineSlotStyle } from "@simplix-react/ui/design";

/** The viewer's title, whole: its last words tell which file is read (a language). Clear of the maximize and close buttons the dialog draws in its corner. */
export const attachmentViewerTitleStyle = defineSlotStyle({
  slot: "console-attachment-viewer-title",
  as: "part",
  base: "break-words pr-16",
  variants: {},
  defaultVariants: {},
});

/**
 * The room the file is drawn in: a share of the window that leaves the dialog's title and footer their own, or the
 * whole frame once the dialog is maximized. By the share alone the dialog of a low window (a laptop of 640px, a
 * phone held sideways) stood over both edges with its close button outside.
 */
export const attachmentViewerStageStyle = defineSlotStyle({
  slot: "console-attachment-viewer-stage",
  as: "part",
  base: "w-full overflow-auto",
  variants: {
    maximized: { true: "min-h-0 flex-1", false: "h-[min(76vh,calc(100dvh-14rem))] min-h-32" },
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

/** The facts of the file at the start of the viewer's footer, apart from the buttons at its end. */
export const attachmentViewerFactsStyle = defineSlotStyle({
  slot: "console-attachment-viewer-facts",
  base: "m-0 mr-auto flex min-w-0 flex-wrap items-center gap-2 pr-3",
  variants: {},
  defaultVariants: {},
});

/** One fact of the file: its label in the muted ink and its value in bold, in a rounded mark. */
export const attachmentViewerFactStyle = defineSlotStyle({
  slot: "console-attachment-viewer-fact",
  base: "inline-flex h-7 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-full border border-border bg-background px-2.5 text-xs tabular-nums text-muted-foreground [&>dd]:m-0 [&>dd]:font-bold [&>dd]:text-foreground",
  variants: {},
  defaultVariants: {},
});
