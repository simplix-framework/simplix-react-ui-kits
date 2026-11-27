import { defineSlotStyle } from "@simplix-react/ui/design";

/** The dot of one node on the rail; the state says whether the node is done, current, ahead or skipped. */
export const historyDotStyle = defineSlotStyle({
  slot: "console-history-dot",
  base: "mt-1.5 rounded-full border-2",
  variants: {
    state: {
      done: "bg-muted-foreground border-muted-foreground",
      active: "bg-primary border-primary ring-4 ring-primary/20",
      pending: "bg-background border-muted-foreground/40",
      skip: "bg-background border-dashed border-muted-foreground/40",
    },
    /** How a reached step ended, where that is more than reached: failed, held up, or finished well. */
    tone: {
      none: "",
      danger: "bg-destructive border-destructive",
      warning: "bg-warning border-warning",
      success: "bg-success border-success",
    },
  },
  defaultVariants: { state: "pending", tone: "none" },
});

/** The hairline from one dot to the next; it is dashed where the next node was skipped. */
export const historyLineStyle = defineSlotStyle({
  slot: "console-history-line",
  // Stands 4px under its dot (the dot is 12px high and sits 6px down) and stops 4px above the next
  // one (which sits 6px below this row's end), so the two gaps are the same at every row height.
  base: "absolute top-5.5 -bottom-0.5 left-1/2 w-0.5 -translate-x-1/2",
  variants: {
    skipped: {
      true: "border-l-2 border-dashed border-muted-foreground/40 bg-transparent",
      false: "rounded-full bg-muted-foreground/40",
    },
  },
  defaultVariants: { skipped: false },
});

/** The column of one node's content; every node but the last holds the rail's line open below it. */
export const historyNodeStyle = defineSlotStyle({
  slot: "console-history-node",
  as: "part",
  base: "",
  variants: {
    open: { true: "pb-4", false: "" },
  },
  defaultVariants: { open: false },
});

/**
 * The elbow: a card under the node it belongs to, starting where the node's own words start, so
 * the branch reads as part of that step rather than as a step of its own. It is not indented
 * further: the rail's column already sets it in, and a rail is read in narrow columns where an
 * indent is width the branch's rows need.
 */
export const historyLaneStyle = defineSlotStyle({
  slot: "console-history-lane",
  as: "part",
  base: "border-l-2",
  variants: {},
  defaultVariants: {},
});
