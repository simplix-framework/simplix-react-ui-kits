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

/** The body under the header: 14px in from the card's edge, its description and fields 12px apart. */
export const formFoldBodyStyle = defineSlotStyle({
  slot: "console-form-fold-body",
  base: "flex flex-col gap-3 p-3.5",
  variants: { rows: { true: "gap-0 p-0 [&>[data-slot=console-form-fold-description]]:px-4 [&>[data-slot=console-form-fold-description]]:pt-3" } },
  defaultVariants: {},
});

/** The grid of the section's fields, 12px apart in both directions. */
export const formFoldFieldsStyle = defineSlotStyle({
  slot: "console-form-fold-fields",
  as: "part",
  base: "gap-3",
  variants: {},
  defaultVariants: {},
});

/** What the section is for, over its fields. */
export const formFoldDescriptionStyle = defineSlotStyle({
  slot: "console-form-fold-description",
  base: "text-sm text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The badges a section carries on its header: in a row after the title, wrapping where the card is narrow, the chevron kept at the end. */
export const formFoldBadgesStyle = defineSlotStyle({
  slot: "console-form-fold-badges",
  base: "me-auto flex flex-wrap gap-2",
  variants: {},
  defaultVariants: {},
});

/** The open-all and close-all buttons above the foldable sections, at the end of their row. */
export const formFoldAllStyle = defineSlotStyle({
  slot: "console-form-fold-all",
  as: "part",
  base: "justify-end gap-2",
  variants: {},
  defaultVariants: {},
});
