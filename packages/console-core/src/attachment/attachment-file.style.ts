import { defineSlotStyle } from "@simplix-react/ui/design";

/** A stored file as a record states it: the button that opens it, then what is known of the file, under the button where the pane is narrow. */
export const attachmentFileStyle = defineSlotStyle({
  slot: "console-attachment-file",
  base: "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5",
  variants: {},
  defaultVariants: {},
});

/** The file's name over its size and description. They take the line of the button while 10rem are left beside it, and a line of their own otherwise. */
export const attachmentFileFactsStyle = defineSlotStyle({
  slot: "console-attachment-file-facts",
  base: "flex min-w-0 grow basis-40 flex-col",
  variants: {},
  defaultVariants: {},
});

/** The name the file was stored under, whole. */
export const attachmentFileNameStyle = defineSlotStyle({
  slot: "console-attachment-file-name",
  base: "min-w-0 break-words text-sm",
  variants: {},
  defaultVariants: {},
});

/** The file's size and description, whole and quieter: no other place of a record states the description. */
export const attachmentFileCaptionStyle = defineSlotStyle({
  slot: "console-attachment-file-caption",
  base: "min-w-0 break-words text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});
