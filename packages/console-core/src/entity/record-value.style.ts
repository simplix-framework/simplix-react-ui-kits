import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * A boolean drawn as a mark: an 18px circle holding a check (true) or a cross (false), on the soft
 * ground of its tone with the glyph in the tone's ink, as the badge it stands for would be toned.
 */
export const recordMarkStyle = defineSlotStyle({
  slot: "console-record-mark",
  base: "inline-flex size-4.5 shrink-0 items-center justify-center rounded-full align-middle [&_svg]:size-3",
  variants: {
    tone: {
      success: "bg-success-soft text-success",
      warning: "bg-warn-soft text-warning",
      pending: "bg-warn-soft text-warning",
      danger: "bg-danger-soft text-destructive",
      info: "bg-primary-soft text-primary",
      processing: "bg-primary-soft text-primary",
      neutral: "bg-muted text-muted-foreground",
    },
  },
  defaultVariants: { tone: "neutral" },
});

/** A small glyph before a text value (a building, a floor): 14px, in the muted ink. */
export const recordValueIconStyle = defineSlotStyle({
  slot: "console-record-value-icon",
  base: "inline-flex shrink-0 text-muted-foreground [&_svg]:size-3.5",
  variants: {},
  defaultVariants: {},
});
