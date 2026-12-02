import { defineSlotStyle } from "@simplix-react/ui/design";

/** A section the reader may fold away: a card with its header row above its fields. */
export const formFoldStyle = defineSlotStyle({
  slot: "console-form-fold",
  base: "flex flex-col rounded-lg border bg-card text-card-foreground",
  variants: {},
  defaultVariants: {},
});

/** The heading that holds the header button, with no type or margin of its own. */
export const formFoldHeadingStyle = defineSlotStyle({
  slot: "console-form-fold-heading",
  base: "m-0 text-sm font-semibold",
  variants: {},
  defaultVariants: {},
});

/**
 * The header row: one button the width of the card, 42px tall, the title at the start and the
 * chevron at the end, on a muted ground ruled off from the fields below while they are shown.
 * Folded, it is the whole card, so it rounds its foot too and draws no rule.
 */
export const formFoldHeadStyle = defineSlotStyle({
  slot: "console-form-fold-head",
  base: "flex h-10.5 w-full cursor-pointer items-center justify-between gap-2 rounded-t-[inherit] bg-muted/50 px-4 text-left focus-visible:outline-none focus-visible:shadow-[var(--focus-halo)]",
  variants: { open: { true: "border-b", false: "rounded-b-[inherit]" } },
  defaultVariants: { open: true },
});

/** The chevron at the end of the header row: down while open, turned to the side while folded. */
export const formFoldChevronStyle = defineSlotStyle({
  slot: "console-form-fold-chevron",
  base: "size-4 shrink-0 text-muted-foreground transition-transform",
  variants: { open: { true: "", false: "-rotate-90" } },
  defaultVariants: { open: true },
});

/** The fields under the header: 14px in from the card's edge and 12px apart, in one or two columns. */
export const formFoldBodyStyle = defineSlotStyle({
  slot: "console-form-fold-body",
  base: "grid grid-cols-1 gap-3 p-3.5",
  variants: { columns: { "1": "", "2": "@sm:grid-cols-2" } },
  defaultVariants: { columns: "1" },
});

/** What the section is for, over its fields, across every column. */
export const formFoldDescriptionStyle = defineSlotStyle({
  slot: "console-form-fold-description",
  base: "col-span-full text-sm text-muted-foreground",
  variants: {},
  defaultVariants: {},
});
