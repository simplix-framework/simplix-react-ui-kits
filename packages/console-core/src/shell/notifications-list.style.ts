import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The panel the bell opens: under the bell, as wide as a message needs and never wider than the
 * window, its own head and a list that scrolls within the window's height.
 */
export const notificationsPanelStyle = defineSlotStyle({
  slot: "console-notifications-panel",
  as: "part",
  base: "w-[min(26rem,calc(100vw-1.5rem))] overflow-hidden p-0",
  variants: {},
  defaultVariants: {},
});

/**
 * The list under the head: the work that waits by area, then the messages, scrolling within itself.
 * In a phone's sheet, whose body already pads and scrolls, it adds neither, and it reaches 4px into the
 * body's side room so its rows start as far from the edge as in the wide panel.
 */
export const notificationsListStyle = defineSlotStyle({
  slot: "console-notifications-list",
  base: "max-h-[min(32rem,calc(100vh-8rem))] p-2 [[data-part=console-phone-screen-body]_&]:max-h-none [[data-part=console-phone-screen-body]_&]:-mx-1 [[data-part=console-phone-screen-body]_&]:p-0",
  variants: {},
  defaultVariants: {},
});

/** The head: the panel's name and the press that settles every message. */
export const notificationsHeadStyle = defineSlotStyle({
  slot: "console-notifications-head",
  base: "gap-2",
  variants: {
    titled: {
      true: "min-h-12 border-b border-border px-4 py-2",
      false: "px-2 pb-1",
    },
  },
  defaultVariants: { titled: true },
});

/** The panel's name in its head, after the bell the top bar draws. */
export const notificationsHeadTitleStyle = defineSlotStyle({
  slot: "console-notifications-head-title",
  base: "gap-2 text-sm font-semibold text-foreground [&>svg]:size-4 [&>svg]:shrink-0",
  variants: {},
  defaultVariants: {},
});

/**
 * One destination with how many wait there: its mark, its name over what waits there, and its count
 * and an arrow at its end, lit on a hover as a message is.
 */
export const notificationsAreaRowStyle = defineSlotStyle({
  slot: "console-notifications-area-row",
  base: "min-h-12 gap-2.5 rounded-lg px-2 py-2 text-left text-sm font-semibold text-foreground transition-colors duration-[var(--dur-fast)] hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
  variants: {},
  defaultVariants: {},
});

/** The count and the arrow at the end of a destination's row. */
export const notificationsAreaRowEndStyle = defineSlotStyle({
  slot: "console-notifications-area-row-end",
  base: "gap-1.5 text-muted-foreground [&>svg]:size-4 [&>svg]:transition-transform [&>svg]:duration-[var(--dur-fast)] [[data-slot=console-notifications-area-row]:hover_&>svg]:translate-x-0.5 [[data-slot=console-notifications-area-row]:hover_&>svg]:text-foreground",
  variants: {},
  defaultVariants: {},
});

/** The rule between the waiting work and the messages. */
export const notificationsRuleStyle = defineSlotStyle({
  slot: "console-notifications-rule",
  base: "mx-2 my-1.5 border-t border-border",
  variants: {},
  defaultVariants: {},
});

/** One message, lit on a hover; an unread one on a faint ground of the confirming blue. */
export const notificationsMessageStyle = defineSlotStyle({
  slot: "console-notifications-message",
  base: "rounded-lg transition-colors duration-[var(--dur-fast)] hover:bg-muted",
  variants: {
    unread: { true: "bg-[color-mix(in_srgb,var(--action-confirm)_6%,var(--card))]", false: "" },
    // The message the list was opened for.
    shown: { true: "outline-2 -outline-offset-2 outline-[var(--action-confirm)]", false: "" },
  },
  defaultVariants: { unread: false, shown: false },
});

/** The message's own press: its mark, title, body and time. */
export const notificationsMessageBodyStyle = defineSlotStyle({
  slot: "console-notifications-message-body",
  base: "gap-2.5 rounded-lg py-2.5 pl-2 pr-1 text-left focus-visible:outline-2 focus-visible:outline-ring",
  variants: {},
  defaultVariants: {},
});

/** The dot on the corner of a message's kind mark while it is unread, ringed off the mark. */
export const notificationsUnreadStyle = defineSlotStyle({
  slot: "console-notifications-unread",
  base: "-right-0.5 -top-0.5 size-2.5 rounded-full ring-2 ring-card",
  variants: { unread: { true: "bg-[var(--action-confirm)]", false: "bg-transparent" } },
  defaultVariants: { unread: false },
});

/** What the message says first: strong while it is unread, over two lines at most unless it is drawn whole. */
export const notificationsTitleStyle = defineSlotStyle({
  slot: "console-notifications-title",
  base: "text-sm leading-snug text-foreground",
  variants: { unread: { true: "font-semibold", false: "font-medium" }, whole: { true: "break-words", false: "line-clamp-2" } },
  defaultVariants: { unread: false, whole: false },
});

/** The message's body, in a softer ink than its title: over two lines at most unless it is drawn whole. */
export const notificationsBodyStyle = defineSlotStyle({
  slot: "console-notifications-body",
  base: "mt-0.5 text-xs font-normal leading-snug text-muted-foreground",
  variants: { whole: { true: "break-words", false: "line-clamp-2" } },
  defaultVariants: { whole: false },
});

/** When a message came, at its end. */
export const notificationsSideStyle = defineSlotStyle({
  slot: "console-notifications-side",
  base: "text-xs text-muted-foreground tabular-nums",
  variants: {},
  defaultVariants: {},
});

/** The round a kind's mark stands in, tinted by its tone. */
export const notificationsKindStyle = defineSlotStyle({
  slot: "console-notifications-kind",
  base: "size-8 rounded-full [&>svg]:size-4",
  variants: {
    tone: {
      info: "bg-[color-mix(in_srgb,var(--tone-info)_14%,var(--card))] text-[var(--tone-info)]",
      success: "bg-[color-mix(in_srgb,var(--tone-success)_14%,var(--card))] text-[var(--tone-success)]",
      warning: "bg-[color-mix(in_srgb,var(--tone-warning)_16%,var(--card))] text-[var(--tone-warning)]",
      danger: "bg-[color-mix(in_srgb,var(--tone-danger)_14%,var(--card))] text-[var(--tone-danger)]",
      neutral: "bg-[var(--surface-3)] text-muted-foreground",
    },
  },
  defaultVariants: { tone: "neutral" },
});

/** The heading over the messages of one day; the first one carries the settling press at its end. */
export const notificationsGroupStyle = defineSlotStyle({
  slot: "console-notifications-group",
  base: "gap-2 px-2 pb-1 pt-2.5 text-xs font-semibold text-muted-foreground",
  variants: { pressed: { true: "pt-1", false: "" } },
  defaultVariants: { pressed: false },
});

/** The strip of the two tabs under the head, on a sunken ground with the chosen tab raised; in a phone's sheet, whose body already pads, it adds no side room. */
export const notificationsTabsStyle = defineSlotStyle({
  slot: "console-notifications-tabs",
  base: "mx-3 mt-2 gap-1 rounded-lg bg-[var(--surface-3)] p-1 [[data-part=console-phone-screen-body]_&]:mx-0 [[data-part=console-phone-screen-body]_&]:mt-0",
  variants: {},
  defaultVariants: {},
});

/** One tab: its mark, its name and its count. */
export const notificationsTabStyle = defineSlotStyle({
  slot: "console-notifications-tab",
  base: "min-h-8 gap-1.5 rounded-md px-2 text-sm transition-colors duration-[var(--dur-fast)] focus-visible:outline-2 focus-visible:outline-ring [&>svg]:size-3.5 [&>svg]:shrink-0",
  variants: {
    chosen: {
      true: "bg-card font-semibold text-foreground shadow-sm",
      false: "font-medium text-muted-foreground hover:text-foreground",
    },
  },
  defaultVariants: { chosen: false },
});

/** The count on a tab: in the confirming blue on the chosen tab, quiet on the other. */
export const notificationsTabCountStyle = defineSlotStyle({
  slot: "console-notifications-tab-count",
  base: "inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums",
  variants: {
    chosen: {
      true: "bg-[var(--action-confirm)] text-[var(--action-confirm-foreground)]",
      false: "bg-[var(--border-strong)] text-foreground",
    },
  },
  defaultVariants: { chosen: false },
});

/** The foot under the messages, holding the press that opens them all. */
export const notificationsFootStyle = defineSlotStyle({
  slot: "console-notifications-foot",
  base: "border-t border-border p-1.5",
  variants: {},
  defaultVariants: {},
});

/** The press that removes a message, at the message's end. */
export const notificationsRemoveStyle = defineSlotStyle({
  slot: "console-notifications-remove",
  base: "pr-1 text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** What the list says when nothing waits and no message stands. */
export const notificationsEmptyStyle = defineSlotStyle({
  slot: "console-notifications-empty",
  base: "gap-2 px-4 py-10 text-center text-sm text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The line over the waiting work that says it was not read, with its press at the end. */
export const notificationsUnreadWorkStyle = defineSlotStyle({
  slot: "console-notifications-unread-work",
  base: "gap-3 rounded-md bg-muted px-3 py-2.5 text-sm text-foreground",
  variants: {},
  defaultVariants: {},
});

/** The dialog's name after the bell. */
export const notificationsDialogTitleStyle = defineSlotStyle({
  slot: "console-notifications-dialog-title",
  base: "gap-2 [&>svg]:size-5 [&>svg]:shrink-0",
  variants: {},
  defaultVariants: {},
});

/**
 * The filters under the dialog's name: read state and period, then the kinds. The header keeps the
 * close button's room at its end (56px against 20px at its start); the filters reach past it to end
 * where the list below ends.
 */
export const notificationsDialogFiltersStyle = defineSlotStyle({
  slot: "console-notifications-dialog-filters",
  base: "-me-9 mt-3 gap-2.5",
  variants: {},
  defaultVariants: {},
});

/** The dialog's list of messages. */
export const notificationsDialogListStyle = defineSlotStyle({
  slot: "console-notifications-dialog-list",
  base: "-mx-2",
  variants: {},
  defaultVariants: {},
});

/** The dialog's foot: how long messages are kept, and the pages. */
export const notificationsDialogFootStyle = defineSlotStyle({
  slot: "console-notifications-dialog-foot",
  base: "gap-2",
  variants: {},
  defaultVariants: {},
});

/** How long messages are kept, at the dialog's foot. */
export const notificationsDialogNoteStyle = defineSlotStyle({
  slot: "console-notifications-dialog-note",
  base: "text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The line of the read state and, at its end, the period. */
export const notificationsDialogControlsStyle = defineSlotStyle({
  slot: "console-notifications-dialog-controls",
  base: "gap-2",
  variants: {},
  defaultVariants: {},
});

/**
 * One choice of the dialog: on a phone it spans the dialog and its options share the width equally.
 */
export const notificationsDialogChoiceStyle = defineSlotStyle({
  slot: "console-notifications-dialog-choice",
  base: "max-sm:w-full max-sm:[&_[data-slot=segmented-control]]:w-full max-sm:[&_[data-slot=segmented-control-item]]:flex-1",
  variants: {},
  defaultVariants: {},
});

/**
 * The kind chips: on a phone one line whose chips share the width equally, tighter so the short names
 * fit; a line still too wide scrolls sideways rather than wrapping.
 */
export const notificationsDialogChipsStyle = defineSlotStyle({
  slot: "console-notifications-dialog-chips",
  base: "max-sm:overflow-x-auto max-sm:[scrollbar-width:none] max-sm:[&>*]:w-full max-sm:[&>*]:flex-nowrap max-sm:[&_button]:flex-1 max-sm:[&_button]:justify-center max-sm:[&_button]:px-1.5",
  variants: {},
  defaultVariants: {},
});

/** How many messages the page holds, and the presses to the pages around it. */
export const notificationsDialogPagerStyle = defineSlotStyle({
  slot: "console-notifications-dialog-pager",
  base: "ml-auto gap-2 text-xs text-muted-foreground tabular-nums [&>[aria-current]]:font-semibold [&>[aria-current]]:text-foreground",
  variants: {},
  defaultVariants: {},
});
