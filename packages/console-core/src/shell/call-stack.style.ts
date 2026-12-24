import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The corner the calls are stacked in: the left edge of the window's body, from under the top bar
 * to its foot. The box itself takes no press, so the screen under its empty part stays in reach.
 * `clears` lifts the stack over what the menu column holds at its foot, which the lowest card would
 * cover: `menuSearch` over the search field ({@link ConsoleMenuSearch}), `menuSearchAndServices`
 * over the search field and the row of services under it ({@link ConsoleServiceLinks}).
 */
export const callStackStyle = defineSlotStyle({
  slot: "console-call-stack",
  base: "pointer-events-none absolute inset-y-0 left-0 z-40 w-80 max-w-full gap-2 p-4",
  variants: {
    clears: {
      none: "",
      menuSearch: "pb-18",
      menuSearchAndServices: "pb-31",
    },
  },
  defaultVariants: { clears: "none" },
});

/** The cards, which scroll among themselves once they outgrow the corner. */
export const callStackListStyle = defineSlotStyle({
  slot: "console-call-stack-list",
  base: "pointer-events-auto min-h-0 gap-2 overflow-auto",
  variants: {},
  defaultVariants: {},
});

/** One call: a floating card with a band at its left edge in the call's tone. */
export const callCardStyle = defineSlotStyle({
  slot: "console-call-card",
  base: "shrink-0 gap-1 rounded-lg border border-l-4 bg-popover px-3.5 py-3 text-popover-foreground shadow-lg",
  variants: {
    tone: {
      warning: "border-l-warning",
      success: "border-l-success",
      danger: "border-l-destructive",
      info: "border-l-primary",
    },
  },
  defaultVariants: { tone: "warning" },
});

/** The card's head line: what kind of call it is, in the call's tone. */
export const callCardHeadStyle = defineSlotStyle({
  slot: "console-call-card-head",
  base: "gap-1 text-xs font-semibold",
  variants: {
    tone: {
      warning: "text-warning",
      success: "text-success",
      danger: "text-destructive",
      info: "text-primary",
    },
  },
  defaultVariants: { tone: "warning" },
});

/**
 * The end of the head line: the count and the control that puts the card away. On a phone each control
 * is a finger wide, drawn into the card's own padding so that the head grows by no line, and stands
 * at the other end of the card from the press that answers.
 */
export const callCardHeadEndStyle = defineSlotStyle({
  slot: "console-call-card-head-end",
  base: "ml-auto gap-1 max-md:-my-2.5 max-md:-mr-2.5 max-md:[&_button]:!size-11",
  variants: {},
  defaultVariants: {},
});

/** Who calls, on one line. */
export const callCardTitleStyle = defineSlotStyle({
  slot: "console-call-card-title",
  base: "truncate text-base font-bold",
  variants: {},
  defaultVariants: {},
});

/** A fact of the call under its title: where, since when. */
export const callCardFactStyle = defineSlotStyle({
  slot: "console-call-card-fact",
  base: "min-w-0 gap-1 text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The line that says the call has its answer. */
export const callCardStatusStyle = defineSlotStyle({
  slot: "console-call-card-status",
  base: "gap-1 pt-1 text-sm font-semibold text-success",
  variants: {},
  defaultVariants: {},
});

/** The row of the press that answers the call: across the card and a finger high on a phone, where a guard presses it on the way. */
export const callCardActionStyle = defineSlotStyle({
  slot: "console-call-card-action",
  base: "pt-1 max-md:pt-2 max-md:[&_button]:!h-11 max-md:[&_button]:!w-full",
  variants: {},
  defaultVariants: {},
});

/** The line under the cards: something about the calls themselves, with one press. */
export const callStackFootStyle = defineSlotStyle({
  slot: "console-call-stack-foot",
  base: "pointer-events-auto shrink-0 gap-2 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg max-md:[&_button]:!h-11",
  variants: {},
  defaultVariants: {},
});
