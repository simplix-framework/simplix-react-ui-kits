import { defineSlotStyle } from "@simplix-react/ui/design";

/** The box a picture is drawn in, which keeps the picture whole: a square (`xs` as tall as a file mark, so a file row keeps its height), or for `lg` a wider box a signature fits. */
export const attachmentThumbnailStyle = defineSlotStyle({
  slot: "console-attachment-thumbnail",
  as: "part",
  base: "flex shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background text-muted-foreground",
  variants: {
    size: { xs: "size-10", sm: "size-18", md: "size-30", lg: "h-40 w-80 max-w-full" },
  },
  defaultVariants: { size: "md" },
});

/** The picture inside the box, fitted without cropping. */
export const attachmentThumbnailImageStyle = defineSlotStyle({
  slot: "console-attachment-thumbnail-image",
  base: "size-full object-contain",
  variants: {},
  defaultVariants: {},
});

/** The sentence a picture that cannot be read leaves in its box. */
export const attachmentThumbnailNoteStyle = defineSlotStyle({
  slot: "console-attachment-thumbnail-note",
  as: "part",
  base: "px-2 text-center",
  variants: {},
  defaultVariants: {},
});
