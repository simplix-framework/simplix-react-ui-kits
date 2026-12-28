import { defineSlotStyle } from "@simplix-react/ui/design";

/** A holder's picture beside their name, round the way a stand-in is. */
export const approvalAvatarStyle = defineSlotStyle({
  slot: "console-approval-avatar",
  as: "part",
  base: "rounded-full",
  variants: {},
  defaultVariants: {},
});

/**
 * The vertical chain. Down a side column of its own it ends with room for the window's status bar;
 * drawn compact inside something else it ends where its last step does.
 */
export const approvalStepsStyle = defineSlotStyle({
  slot: "console-approval-steps",
  base: "",
  variants: { compact: { true: "", false: "pb-10" } },
  defaultVariants: { compact: false },
});

/** One step of the vertical chain; the step in hand is set on a soft ground. */
export const approvalStepStyle = defineSlotStyle({
  slot: "console-approval-step",
  base: "rounded-md px-2 py-1.5",
  variants: {
    state: { done: "", now: "bg-primary/5", wait: "", reject: "" },
    /** A compact chain keeps a step's words closer to its marker, where every character of width counts. */
    compact: { true: "gap-2.5", false: "gap-3" },
  },
  defaultVariants: { state: "wait", compact: false },
});

/** A step's name and its state on one line, kept apart where the state follows the name closely. */
export const approvalStepHeadStyle = defineSlotStyle({
  slot: "console-approval-step-head",
  base: "gap-x-2",
  variants: {},
  defaultVariants: {},
});

/**
 * The rule joining a step's marker to the next, drawn in the success colour once the step is done:
 * the accent is kept for the step in hand, and a red brand's accent would read as a rejection.
 */
export const approvalRuleStyle = defineSlotStyle({
  slot: "console-approval-rule",
  base: "",
  variants: { done: { true: "bg-success", false: "bg-border" } },
  defaultVariants: { done: false },
});

/**
 * A step's round marker: its number, or a tick or a cross once decided. An approved step is drawn in
 * the success colour and only the step in hand in the accent, so the two never read as one state.
 */
export const approvalMarkerStyle = defineSlotStyle({
  slot: "console-approval-marker",
  base: "mt-0.5 rounded-full text-xs font-semibold",
  variants: {
    state: {
      done: "bg-success text-white",
      now: "bg-primary text-primary-foreground ring-4 ring-primary/15",
      wait: "border border-border bg-background text-muted-foreground",
      reject: "bg-destructive text-destructive-foreground",
    },
  },
  defaultVariants: { state: "wait" },
});

/** The reader's actions on the step in hand, a step under its lines. */
export const approvalActionsStyle = defineSlotStyle({
  slot: "console-approval-actions",
  as: "part",
  base: "mt-1",
  variants: {},
  defaultVariants: {},
});

/** The wrapper a blocked action is focused through, so its reason is reachable by keyboard. */
export const approvalActionBlockedStyle = defineSlotStyle({
  slot: "console-approval-action-blocked",
  base: "rounded-md focus-visible:outline-2 focus-visible:outline-ring",
  variants: {},
  defaultVariants: {},
});
