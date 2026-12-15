import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * A verb the reader cannot use: the wrapper that takes the hover, the focus and the press for its
 * disabled button, which takes no pointer so a press reaches the wrapper.
 */
export const verbBlockedStyle = defineSlotStyle({
  slot: "console-verb-blocked",
  base: "rounded-md focus-visible:outline-2 focus-visible:outline-ring [&>button]:pointer-events-none",
  variants: {},
  defaultVariants: {},
});

/**
 * The tooltip that says why a verb cannot be used: the dialog's own surface, with a line and a
 * soft shadow, in place of the framework tooltip's inverted bubble. Its colours are the
 * `--reason-tip-*` tokens, which follow the theme's popover by default.
 */
export const verbReasonStyle = defineSlotStyle({
  slot: "console-verb-reason",
  as: "part",
  base: "flex max-w-72 items-start gap-2 border border-[var(--reason-tip-line)] !bg-[var(--reason-tip-bg)] px-3 py-2 text-xs leading-normal !text-[var(--reason-tip-fg)] shadow-[var(--reason-tip-shadow)] [&_[data-slot=tooltip-arrow]]:!bg-[var(--reason-tip-bg)] [&_[data-slot=tooltip-arrow]]:!fill-[var(--reason-tip-bg)] [&_[data-slot=tooltip-arrow]]:border-r [&_[data-slot=tooltip-arrow]]:border-b [&_[data-slot=tooltip-arrow]]:border-[var(--reason-tip-line)]",
  variants: {},
  defaultVariants: {},
});

/** The mark at the start of a verb's reason. */
export const verbReasonIconStyle = defineSlotStyle({
  slot: "console-verb-reason-icon",
  base: "mt-0.5 size-4 shrink-0 text-[var(--reason-tip-icon)]",
  variants: {},
  defaultVariants: {},
});

/**
 * A note that explains a detail, a form or a dialog: a card on the raised surface, with an
 * optional icon at its start. `plain` is the same sentence inside a card that already frames it.
 */
export const recordNoteStyle = defineSlotStyle({
  slot: "console-record-note",
  base: "flex items-start gap-2 text-xs leading-relaxed text-muted-foreground",
  variants: {
    framed: {
      true: "rounded-lg border border-border bg-muted/40 px-3 py-2.5",
      false: "",
    },
  },
  defaultVariants: { framed: true },
});

/** The icon at the start of a framed note. */
export const recordNoteIconStyle = defineSlotStyle({
  slot: "console-record-note-icon",
  base: "mt-px size-4 shrink-0 text-muted-foreground",
  variants: {},
  defaultVariants: {},
});
