import { defineSlotStyle } from "@simplix-react/ui/design";

/** The box a stored picture is drawn in: a square that keeps the picture whole. */
export const attachmentThumbnailStyle = defineSlotStyle({
  slot: "console-attachment-thumbnail",
  as: "part",
  base: "flex shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background text-muted-foreground",
  variants: {
    size: { sm: "size-18", md: "size-30" },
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
