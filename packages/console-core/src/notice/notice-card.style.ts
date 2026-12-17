import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The banner's glyph lowered to the middle of the title line, which stands as tall as the controls
 * at the card's right (see {@link noticeTitleStyle}): 6px into the 28px of a card with its own
 * button, 4px into the 24px of a card with the close button alone.
 */
const NOTICE_ICON_LINE = {
  action: {
    true: "[&_[data-slot=alert-banner-icon]]:mt-1.5",
    false: "[&_[data-slot=alert-banner-icon]]:mt-1",
  },
} as const;

/** The slot a notice card is drawn on; the kind says what the card is saying. */
export const noticeCardStyle = defineSlotStyle({
  slot: "console-notice-card",
  // A card brought back draws the shared entrance on the base duration and the spring.
  base: "duration-[var(--dur-base)] ease-[var(--ease-spring)] break-keep [overflow-wrap:anywhere]",
  variants: {
    kind: { help: "", warning: "", info: "", danger: "" },
    ...NOTICE_ICON_LINE,
  },
  defaultVariants: { kind: "info", action: false },
});

/** The slot a help notice card is drawn on: the card a page keeps beside its figures to open an explanation. */
export const explanationCardStyle = defineSlotStyle({
  slot: "console-explanation-card",
  base: "duration-[var(--dur-base)] ease-[var(--ease-spring)] break-keep [overflow-wrap:anywhere]",
  variants: {
    kind: { help: "" },
    ...NOTICE_ICON_LINE,
  },
  defaultVariants: { kind: "help", action: false },
});

/** The title and the line under it; classic stacks them. */
export const noticeTextStyle = defineSlotStyle({
  slot: "console-notice-text",
  base: "flex-col",
  variants: {
    // An explanation sets its title and the line under it side by side on one row.
    kind: { help: "flex-row flex-wrap items-baseline gap-x-2.5", warning: "", info: "", danger: "" },
  },
  defaultVariants: { kind: "info" },
});

/**
 * The card's title. Its line stands as tall as the controls at the card's right (the card's own
 * button, or the close button alone) and centres the words in it, so the title, the glyph and the
 * controls share one middle; a line under the title starts below it.
 */
export const noticeTitleStyle = defineSlotStyle({
  slot: "console-notice-title",
  as: "part",
  base: "flex items-center",
  variants: {
    action: { true: "min-h-7", false: "min-h-6" },
  },
  defaultVariants: { action: false },
});

/** The card's own button. */
export const noticeActionStyle = defineSlotStyle({
  slot: "console-notice-action",
  as: "part",
  base: "",
  variants: {
    kind: { help: "gap-1", warning: "", info: "", danger: "" },
  },
  defaultVariants: { kind: "info" },
});

/** The chevron on a button that opens the card's body; it turns over as the body opens. */
export const noticeChevronStyle = defineSlotStyle({
  slot: "console-notice-chevron",
  // Turns as the explanation opens inside the card.
  base: "block size-3.5 transition-transform duration-[var(--dur-base)] ease-[var(--ease)]",
  variants: {
    open: { true: "rotate-180", false: "" },
  },
  defaultVariants: { open: false },
});

/** What the card's button opens inside the card: rows that grow from nothing. */
export const noticeBodyStyle = defineSlotStyle({
  slot: "console-notice-body",
  base: "transition-[grid-template-rows] duration-[var(--dur-base)] ease-[var(--ease)]",
  variants: {
    open: { true: "grid-rows-[1fr]", false: "grid-rows-[0fr]" },
  },
  defaultVariants: { open: false },
});

/** The row of verbs under a card's text. */
export const noticeActionsStyle = defineSlotStyle({
  slot: "console-notice-actions",
  base: "mt-3 gap-1.5",
  variants: {},
  defaultVariants: {},
});
