import { defineSlotStyle } from "@simplix-react/ui/design";

/** A stored file as a record states it: the button that opens it, then what is known of the file. */
export const attachmentFileStyle = defineSlotStyle({
  slot: "console-attachment-file",
  base: "flex min-w-0 items-center gap-3",
  variants: {},
  defaultVariants: {},
});

/** The file's name over its size and description, which give way to the button when the column is narrow. */
export const attachmentFileFactsStyle = defineSlotStyle({
  slot: "console-attachment-file-facts",
  base: "flex min-w-0 flex-col",
  variants: {},
  defaultVariants: {},
});

/** The name the file was stored under, on one line. */
export const attachmentFileNameStyle = defineSlotStyle({
  slot: "console-attachment-file-name",
  base: "min-w-0 truncate text-sm",
  variants: {},
  defaultVariants: {},
});

/** The file's size and description, on one quieter line. */
export const attachmentFileCaptionStyle = defineSlotStyle({
  slot: "console-attachment-file-caption",
  base: "min-w-0 truncate text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});
