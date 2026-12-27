import { defineSlotStyle } from "@simplix-react/ui/design";

/** The button a small picture is pressed through: no larger than the picture's own box, which it is told apart by its corner mark. */
export const attachmentPictureStyle = defineSlotStyle({
  slot: "console-attachment-picture",
  base: "relative inline-flex shrink-0 cursor-pointer rounded-md outline-none hover:ring-1 hover:ring-ring focus-visible:ring-2 focus-visible:ring-ring",
  variants: {},
  defaultVariants: {},
});

/** The mark in the picture's corner that says it opens larger, on a ground of its own so it is read over any picture. */
export const attachmentPictureMarkStyle = defineSlotStyle({
  slot: "console-attachment-picture-mark",
  base: "absolute right-1 bottom-1 flex rounded-sm bg-background/90 p-0.5 text-foreground [&>svg]:size-3.5",
  variants: {},
  defaultVariants: {},
});
