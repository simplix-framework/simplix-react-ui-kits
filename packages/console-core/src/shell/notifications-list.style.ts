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

/** The panel's name in its head. */
export const notificationsHeadTitleStyle = defineSlotStyle({
  slot: "console-notifications-head-title",
  base: "text-sm font-semibold text-foreground",
  variants: {},
  defaultVariants: {},
});

/**
 * One destination with how many wait there, drawn as the press it is: a framed row on the raised
 * ground with its count and an arrow at its end, its ground and line deepened on a hover. It spans
 * what a message spans, and its name starts where a message's title does.
 */
export const notificationsAreaRowStyle = defineSlotStyle({
  slot: "console-notifications-area-row",
  base: "mb-1 min-h-11 gap-2.5 rounded-lg border border-border bg-[var(--surface-2)] px-2 py-2 text-left text-sm font-semibold text-foreground transition-colors duration-[var(--dur-fast)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-3)] focus-visible:outline-2 focus-visible:outline-ring [&_[data-slot=console-notifications-unread]]:mt-0",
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

/**
 * One message, on the panel's own ground and lit on a hover, ruled off from the next; its removing
 * control shows on a hover or the focus, and always on a screen with no hover.
 */
export const notificationsMessageStyle = defineSlotStyle({
  slot: "console-notifications-message",
  base: "border-b border-border transition-colors duration-[var(--dur-fast)] last:border-b-0 hover:bg-muted",
  variants: { unread: { true: "", false: "" } },
  defaultVariants: { unread: false },
});

/** The message's own press: its mark, title, body and time. */
export const notificationsMessageBodyStyle = defineSlotStyle({
  slot: "console-notifications-message-body",
  base: "gap-2.5 px-2 py-3 pr-9 text-left focus-visible:outline-2 focus-visible:outline-ring",
  variants: {},
  defaultVariants: {},
});

/** The mark before a message: a dot while it is unread, its place kept once it is read. */
export const notificationsUnreadStyle = defineSlotStyle({
  slot: "console-notifications-unread",
  base: "mt-1.5 size-2 rounded-full",
  variants: { unread: { true: "bg-primary", false: "bg-transparent" } },
  defaultVariants: { unread: false },
});

/** What the message says first: strong while it is unread. */
export const notificationsTitleStyle = defineSlotStyle({
  slot: "console-notifications-title",
  base: "text-sm text-foreground",
  variants: { unread: { true: "font-semibold", false: "font-medium" } },
  defaultVariants: { unread: false },
});

/** The message's body, over two lines at most, in a softer ink than its title and darker than its time. */
export const notificationsBodyStyle = defineSlotStyle({
  slot: "console-notifications-body",
  base: "mt-0.5 line-clamp-2 text-(length:--fs-cell) leading-snug text-foreground/75",
  variants: {},
  defaultVariants: {},
});

/** When the message came: the smallest and lightest line, after a clock mark. */
export const notificationsSubStyle = defineSlotStyle({
  slot: "console-notifications-sub",
  base: "mt-1.5 gap-1 text-xs text-muted-foreground tabular-nums [&_svg]:size-3 [&_svg]:shrink-0",
  variants: {},
  defaultVariants: {},
});

/** The control that removes a message, at the message's corner. */
export const notificationsRemoveStyle = defineSlotStyle({
  slot: "console-notifications-remove",
  base: "right-1.5 top-2.5 opacity-0 transition-opacity duration-[var(--dur-fast)] [[data-slot=console-notifications-message]:hover_&]:opacity-100 [[data-slot=console-notifications-message]:focus-within_&]:opacity-100 [@media(hover:none)]:opacity-100",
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
