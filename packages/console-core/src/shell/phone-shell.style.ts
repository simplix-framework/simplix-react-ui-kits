import { defineSlotStyle } from "@simplix-react/ui/design";

/** The bar at the top of a phone screen. */
export const phoneBarStyle = defineSlotStyle({
  slot: "console-phone-bar",
  as: "part",
  base: "border-b border-border bg-card px-2 py-1",
  variants: {},
  defaultVariants: {},
});

/** The menu button at the head of the phone bar. */
export const phoneBarMenuStyle = defineSlotStyle({
  slot: "console-phone-bar-menu",
  as: "part",
  base: "shrink-0",
  variants: {},
  defaultVariants: {},
});

/**
 * The phone bar's 「⋮」 and the column it grows into: one face from the button down, the neutral
 * ground the bar's other buttons stand on (the menu, the bell), its height eased open over the
 * screen below. `open` lets the column show what it holds.
 */
export const phoneBarMoreStyle = defineSlotStyle({
  slot: "console-phone-bar-more",
  base: "absolute right-0 top-0 z-30 flex flex-col items-end overflow-hidden rounded-md bg-[var(--surface-2)] transition-[max-height,box-shadow] duration-[var(--dur-base)] ease-[var(--ease)]",
  variants: { open: { true: "max-h-[calc(100dvh-1rem)] w-max min-w-44 max-w-[calc(100vw-1rem)] overflow-y-auto shadow-lg", false: "max-h-11 w-11" } },
  defaultVariants: { open: false },
});

/** The 「⋮」 itself, at the head of the column. */
export const phoneBarMoreToggleStyle = defineSlotStyle({
  slot: "console-phone-bar-more-toggle",
  as: "part",
  base: "shrink-0 rounded-none bg-transparent",
  variants: {},
  defaultVariants: {},
});

/**
 * The controls the column holds, one under another below the 「⋮」: each a row a finger lands on, its icon
 * and the name it has for a screen reader beside it, since an icon alone is a guess on a touch screen,
 * which has no hover to name it. A control that draws words of its own carries no such name and keeps them.
 */
export const phoneBarMoreItemsStyle = defineSlotStyle({
  slot: "console-phone-bar-more-items",
  base: "flex w-full flex-col gap-1 pb-1 [&>*]:shrink-0 [&_:is(button,a)[aria-label]]:!h-auto [&_:is(button,a)[aria-label]]:!min-h-11 [&_:is(button,a)[aria-label]]:!w-full [&_:is(button,a)[aria-label]]:!justify-start [&_:is(button,a)[aria-label]]:!gap-3 [&_:is(button,a)[aria-label]]:!px-3.5 [&_:is(button,a)[aria-label]]:!whitespace-normal [&_:is(button,a)[aria-label]]:text-left [&_:is(button,a)[aria-label]]:text-sm [&_:is(button,a)[aria-label]_svg]:!size-5 [&_:is(button,a)[aria-label]]:after:content-[attr(aria-label)]",
  variants: {},
  defaultVariants: {},
});

/** The page title in the bar at the top of a phone screen: the screen's one level-one heading, drawn at the bar's weight. */
export const phoneBarTitleStyle = defineSlotStyle({
  slot: "console-phone-bar-title",
  as: "part",
  base: "font-semibold",
  variants: {},
  defaultVariants: {},
});

/** The row of areas at the bottom of a phone screen. */
export const phoneTabbarStyle = defineSlotStyle({
  slot: "console-phone-tabbar",
  base: "border-t border-border bg-card",
  variants: {},
  defaultVariants: {},
});

/**
 * One entry of the phone's tab bar; the current one is in the primary colour. An unbuilt one keeps
 * its label's contrast (4.5:1 at least, read in daylight on a site) and says why in its tooltip.
 */
export const phoneTabStyle = defineSlotStyle({
  slot: "console-phone-tab",
  // The tabs run edge to edge against the window's bottom and sides, so their halo is drawn inside them.
  base: "[--focus-halo:var(--focus-halo-inset)] gap-0.5 py-1.5 focus-visible:outline-none focus-visible:shadow-[var(--focus-halo)]",
  variants: {
    active: { true: "text-[var(--primary-text,color-mix(in_oklab,var(--primary)_70%,black))]", false: "text-muted-foreground" },
    unbuilt: { true: "cursor-not-allowed disabled:opacity-100", false: "" },
  },
  defaultVariants: { active: false, unbuilt: false },
});

/** The count on a tab. */
export const phoneTabBadgeStyle = defineSlotStyle({
  slot: "console-phone-tab-badge",
  base: "rounded-full bg-destructive px-1 text-center text-[0.625rem] font-medium leading-4 text-destructive-foreground",
  variants: {},
  defaultVariants: {},
});

/** The name under a tab's icon. */
export const phoneTabLabelStyle = defineSlotStyle({
  slot: "console-phone-tab-label",
  base: "text-xs",
  variants: {},
  defaultVariants: {},
});

/** The strip that scrolls sideways under the bar. */
export const phoneStripStyle = defineSlotStyle({
  slot: "console-phone-strip",
  base: "border-b border-border",
  variants: {},
  defaultVariants: {},
});

/** The screen's own action, at the near end of the reach. */
export const phoneActionBarStyle = defineSlotStyle({
  slot: "console-phone-action-bar",
  as: "part",
  base: "border-t border-border bg-card px-3 py-2",
  variants: {},
  defaultVariants: {},
});

/** A whole card that is one control; the accent marks the row the reader has not dealt with. */
export const phoneRowButtonStyle = defineSlotStyle({
  slot: "console-phone-row-button",
  base: "rounded-lg border px-3 py-2 text-left",
  variants: {
    accent: {
      true: "border-l-4 border-l-primary bg-card",
      false: "border-border bg-background",
    },
  },
  defaultVariants: { accent: false },
});

/**
 * A phone screen's own padded body: the gutter between the chrome and the content. Inputs inside it
 * are 48px tall for a thumb, and a small control (a clear button, a check box) keeps its drawn size
 * but answers a 44px square around it.
 */
export const phoneScreenBodyStyle = defineSlotStyle({
  slot: "console-phone-screen-body",
  as: "part",
  base: "p-3 [&_[data-slot=input]]:h-12 [&_[data-slot=field-select-trigger]]:h-12 [&_[data-slot=date-picker-trigger]]:h-12 [&_textarea]:min-h-24 [&_[data-slot=field-clear-button]]:relative [&_[data-slot=field-clear-button]]:after:absolute [&_[data-slot=field-clear-button]]:after:-inset-3 [&_[data-slot=field-clear-button]]:after:content-[''] [&_[role=checkbox]]:relative [&_[role=checkbox]]:after:absolute [&_[role=checkbox]]:after:-inset-3.5 [&_[role=checkbox]]:after:content-['']",
  variants: {},
  defaultVariants: {},
});

/** What a phone screen says when it has nothing to list. */
export const phoneEmptyStyle = defineSlotStyle({
  slot: "console-phone-empty",
  as: "part",
  base: "py-8 text-center",
  variants: {},
  defaultVariants: {},
});

/** The sheet the phone's menu tab raises from the bottom edge. */
export const phoneMenuSheetStyle = defineSlotStyle({
  slot: "console-phone-menu-sheet",
  as: "part",
  base: "gap-3 rounded-t-lg pb-4 [&_[data-slot=sheet-title]_a]:inline-flex [&_[data-slot=sheet-title]_a]:min-h-11 [&_[data-slot=sheet-title]_a]:items-center",
  variants: {},
  defaultVariants: {},
});

/** The sheet's title with a press on its line, kept clear of the sheet's close control. */
export const phoneMenuSheetTitleRowStyle = defineSlotStyle({
  slot: "console-phone-menu-sheet-title-row",
  base: "min-h-11 gap-2 pr-12",
  variants: {},
  defaultVariants: {},
});
