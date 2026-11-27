import { defineSlotStyle } from "@simplix-react/ui/design";

/** What the bell opens: the work that waits by area, then the messages, scrolling within itself. */
export const notificationsListStyle = defineSlotStyle({
  slot: "console-notifications-list",
  base: "max-h-96 gap-1",
  variants: {},
  defaultVariants: {},
});

/** The row over the list that settles every message at once. */
export const notificationsHeadStyle = defineSlotStyle({
  slot: "console-notifications-head",
  base: "",
  variants: {},
  defaultVariants: {},
});

/** The name of an area the work waits in. */
export const notificationsAreaStyle = defineSlotStyle({
  slot: "console-notifications-area",
  base: "px-2 pt-1 text-xs font-medium text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** One destination with how many wait there. */
export const notificationsAreaRowStyle = defineSlotStyle({
  slot: "console-notifications-area-row",
  base: "gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted",
  variants: {},
  defaultVariants: {},
});

/** The rule between the waiting work and the messages. */
export const notificationsRuleStyle = defineSlotStyle({
  slot: "console-notifications-rule",
  base: "border-t",
  variants: {},
  defaultVariants: {},
});

/** One message; one not yet read stands on a tinted ground. */
export const notificationsMessageStyle = defineSlotStyle({
  slot: "console-notifications-message",
  base: "rounded-md hover:bg-muted",
  variants: { unread: { true: "bg-primary/5", false: "" } },
  defaultVariants: { unread: false },
});

/** The message's own press: its mark, title, body and time. */
export const notificationsMessageBodyStyle = defineSlotStyle({
  slot: "console-notifications-message-body",
  base: "gap-2 px-2 py-2 pr-8 text-left",
  variants: {},
  defaultVariants: {},
});

/** The mark of a message not yet read. */
export const notificationsUnreadStyle = defineSlotStyle({
  slot: "console-notifications-unread",
  base: "rounded-full bg-primary",
  variants: {},
  defaultVariants: {},
});

/** What the message says first. */
export const notificationsTitleStyle = defineSlotStyle({
  slot: "console-notifications-title",
  base: "text-sm font-medium",
  variants: {},
  defaultVariants: {},
});

/** The message's second line, and when it came. */
export const notificationsSubStyle = defineSlotStyle({
  slot: "console-notifications-sub",
  base: "text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The control that removes a message, at the message's corner. */
export const notificationsRemoveStyle = defineSlotStyle({
  slot: "console-notifications-remove",
  base: "right-1 top-1.5",
  variants: {},
  defaultVariants: {},
});

/** What the list says when nothing waits and no message stands. */
export const notificationsEmptyStyle = defineSlotStyle({
  slot: "console-notifications-empty",
  base: "px-2 py-3 text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});
