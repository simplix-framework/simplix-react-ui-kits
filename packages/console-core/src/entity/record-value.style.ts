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

/**
 * A code a person reads off the screen to type elsewhere (`code: "display"`): 30px semibold in the
 * monospaced face, letter-spaced so each character stands apart, kept on one line.
 */
export const recordCodeDisplayStyle = defineSlotStyle({
  slot: "console-record-code-display",
  base: "font-mono text-3xl leading-tight font-semibold tracking-(--console-code-tracking) whitespace-nowrap text-foreground",
  variants: {},
  defaultVariants: {},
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

/**
 * A badge drawn in a category hue (`RecordBadge.hue`) rather than a status tone: the badge inside keeps
 * its size and type and takes the hue's soft ground and strong ink, with no border.
 */
export const recordBadgeHueStyle = defineSlotStyle({
  slot: "console-record-badge-hue",
  base: "inline-flex whitespace-nowrap [&>[data-slot=status-badge]]:!border-transparent",
  variants: {
    hue: {
      blue: "[&>[data-slot=status-badge]]:!bg-[var(--hue-blue)] [&>[data-slot=status-badge]]:!text-[var(--hue-blue-ink)]",
      violet: "[&>[data-slot=status-badge]]:!bg-[var(--hue-violet)] [&>[data-slot=status-badge]]:!text-[var(--hue-violet-ink)]",
      green: "[&>[data-slot=status-badge]]:!bg-[var(--hue-green)] [&>[data-slot=status-badge]]:!text-[var(--hue-green-ink)]",
      amber: "[&>[data-slot=status-badge]]:!bg-[var(--hue-amber)] [&>[data-slot=status-badge]]:!text-[var(--hue-amber-ink)]",
      rose: "[&>[data-slot=status-badge]]:!bg-[var(--hue-rose)] [&>[data-slot=status-badge]]:!text-[var(--hue-rose-ink)]",
      slate: "[&>[data-slot=status-badge]]:!bg-[var(--hue-slate)] [&>[data-slot=status-badge]]:!text-[var(--hue-slate-ink)]",
    },
  },
  defaultVariants: { hue: "slate" },
});

/**
 * The glyph before a text value drawn as a tile in a category hue (`iconHue`): a 22px rounded square
 * on the hue's soft ground, the 14px glyph in its strong ink.
 */
export const recordIconTileStyle = defineSlotStyle({
  slot: "console-record-icon-tile",
  base: "inline-flex size-5.5 shrink-0 items-center justify-center rounded-md [&_svg]:size-3.5",
  variants: {
    hue: {
      blue: "bg-[var(--hue-blue)] text-[var(--hue-blue-ink)]",
      violet: "bg-[var(--hue-violet)] text-[var(--hue-violet-ink)]",
      green: "bg-[var(--hue-green)] text-[var(--hue-green-ink)]",
      amber: "bg-[var(--hue-amber)] text-[var(--hue-amber-ink)]",
      rose: "bg-[var(--hue-rose)] text-[var(--hue-rose-ink)]",
      slate: "bg-[var(--hue-slate)] text-[var(--hue-slate-ink)]",
    },
  },
  defaultVariants: { hue: "slate" },
});

/**
 * A long text read as prose (a statute): the body face at the body size, its stored line breaks kept
 * and its lines wrapped between words (`break-keep` so a Korean word is not split between syllables,
 * `overflow-wrap: anywhere` so an unbroken string still wraps), scrolling inside a box of about 60% of
 * the window's height and never less than the verbatim block's `max-h-60`. It is drawn on the
 * verbatim block's surface (`console-notice-box-card`), so the two read as one family, and its text
 * is selected as ordinary text. The halo marks it when the keyboard takes it to scroll.
 */
export const recordProseBlockStyle = defineSlotStyle({
  slot: "console-record-prose-block",
  base: "block w-full max-h-[max(60vh,var(--spacing)*60)] overflow-auto overscroll-contain whitespace-pre-wrap break-keep [overflow-wrap:anywhere] font-sans text-(length:--fs-body) leading-relaxed text-foreground focus-visible:outline-none focus-visible:shadow-[var(--focus-halo)]",
  variants: {},
  defaultVariants: {},
});
