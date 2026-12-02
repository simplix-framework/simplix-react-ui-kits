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

/**
 * A reference drawn with its open button (`ConsoleProduct.references: "open"`): the name in body text,
 * ellipsized in a narrow column, and after it the peek trigger as a 24px ghost square whose 14px glyph
 * sits in the muted ink and darkens on hover. Its outer box gives the line 20px, as a value's line is.
 */
export const recordReferenceStyle = defineSlotStyle({
  slot: "console-record-reference",
  base: "inline-flex min-w-0 max-w-full items-center gap-1 [&>button]:!-my-0.5 [&>button]:size-6 [&>button]:text-muted-foreground [&>button:hover]:text-foreground [&>button_svg]:!size-3.5",
  variants: {},
  defaultVariants: {},
});
