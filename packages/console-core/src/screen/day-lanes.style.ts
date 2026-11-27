import { defineSlotStyle } from "@simplix-react/ui/design";

/** The scrolling box of a day's lanes: it scrolls both ways and holds the head and the name column in view. */
export const dayLanesStyle = defineSlotStyle({
  slot: "console-day-lanes",
  as: "part",
  base: "relative min-h-0 flex-1 overflow-auto rounded-md border bg-card",
  variants: {},
  defaultVariants: {},
});

/** One row across the box: the head, or a lane. A lane's row is as tall as two lines of its name cell. */
export const dayLaneRowStyle = defineSlotStyle({
  slot: "console-day-lane-row",
  as: "part",
  base: "flex min-w-full w-max border-b border-border/50",
  variants: {
    /** The head stays at the top while the lanes scroll under it. */
    head: { true: "sticky top-0 z-20 bg-card text-xs text-muted-foreground", false: "h-14" },
    /** The lane whose record is open beside the plot. */
    selected: { true: "bg-accent/40", false: "" },
  },
  defaultVariants: { head: "false", selected: "false" },
});

/** The name cell, held at the left edge while the axis scrolls under it. */
export const dayLaneNameStyle = defineSlotStyle({
  slot: "console-day-lane-name",
  as: "part",
  base: "sticky left-0 z-10 flex w-80 shrink-0 items-center gap-2 border-r bg-card px-3 text-left",
  variants: {
    /** A lane's name cell opens its record. */
    pressable: { true: "cursor-pointer hover:bg-muted/60 focus-visible:outline-none focus-visible:shadow-[var(--focus-halo)]", false: "h-8 justify-between" },
    selected: { true: "bg-accent", false: "" },
  },
  defaultVariants: { pressable: "false", selected: "false" },
});

/** The two lines of a name cell: who and when, then what for and what happened. */
export const dayLaneLinesStyle = defineSlotStyle({
  slot: "console-day-lane-lines",
  as: "part",
  base: "flex min-w-0 flex-1 flex-col",
  variants: {},
  defaultVariants: {},
});

/** One line of a name cell: its lead on the left, its figure on the right. */
export const dayLaneLineStyle = defineSlotStyle({
  slot: "console-day-lane-line",
  as: "part",
  base: "flex min-w-0 items-center justify-between gap-2",
  variants: {
    /** The second line is the quieter one. */
    quiet: { true: "text-xs text-muted-foreground", false: "text-sm font-medium" },
  },
  defaultVariants: { quiet: "false" },
});

/** The axis cell of a row: the day laid out left to right, wider than the box at a narrower scale. */
export const dayLaneAxisStyle = defineSlotStyle({
  slot: "console-day-lane-axis",
  as: "part",
  base: "relative shrink-0",
  variants: {
    /** The least width an hour keeps, so the clock labels never run into each other. */
    scale: { day: "min-w-xl", half: "min-w-5xl", quarter: "min-w-5xl" },
    /** A lane's axis is pressed to look at its bar. */
    pressable: { true: "cursor-pointer focus-visible:outline-none focus-visible:shadow-[var(--focus-halo)]", false: "h-8" },
  },
  defaultVariants: { scale: "half", pressable: "false" },
});

/** A gridline of the axis, drawn through every row. */
export const dayLaneTickStyle = defineSlotStyle({
  slot: "console-day-lane-tick",
  as: "part",
  base: "pointer-events-none absolute inset-y-0 border-l border-border/50",
  variants: {},
  defaultVariants: {},
});

/** The clock of a gridline, centred on it in the head. */
export const dayLaneTickLabelStyle = defineSlotStyle({
  slot: "console-day-lane-tick-label",
  as: "part",
  base: "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap tabular-nums",
  variants: {},
  defaultVariants: {},
});

/** The line of the present moment, through every row of today. */
export const dayLaneNowStyle = defineSlotStyle({
  slot: "console-day-lane-now",
  as: "part",
  base: "pointer-events-none absolute inset-y-0 z-10 border-l-2 border-foreground",
  variants: {},
  defaultVariants: {},
});

/** The clock of the present moment, on its line in the head. */
export const dayLaneNowLabelStyle = defineSlotStyle({
  slot: "console-day-lane-now-label",
  as: "part",
  base: "absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded bg-foreground px-1 text-xs font-medium tabular-nums text-background",
  variants: {},
  defaultVariants: {},
});

/** The planned window of a lane: the frame its bars are read against. */
export const dayLaneFrameStyle = defineSlotStyle({
  slot: "console-day-lane-frame",
  as: "part",
  base: "absolute top-1/2 h-6 -translate-y-1/2 rounded",
  variants: {
    /** A plain frame is a quiet block; a dashed one is outlined in the lane's own colour. */
    look: { plain: "bg-muted", dashed: "border border-dashed" },
  },
  defaultVariants: { look: "plain" },
});

/** What happened in a lane, over its frame. */
export const dayLaneBarStyle = defineSlotStyle({
  slot: "console-day-lane-bar",
  as: "part",
  base: "absolute top-1/2 h-4 -translate-y-1/2 rounded-sm",
  variants: {
    /** A soft bar is the part before the planned start; a dashed one is something still open. */
    look: { solid: "", soft: "opacity-40", dashed: "border border-dashed opacity-60" },
  },
  defaultVariants: { look: "solid" },
});

/** The mark at an end of a frame or a bar that the day cuts. */
export const dayLaneClipStyle = defineSlotStyle({
  slot: "console-day-lane-clip",
  as: "part",
  base: "absolute inset-y-0 w-1.5 bg-foreground/40",
  variants: {
    end: { start: "left-0 rounded-l-sm", end: "right-0 rounded-r-sm" },
  },
  defaultVariants: { end: "start" },
});

/** What the plot says when it has no lane to draw. */
export const dayLanesEmptyStyle = defineSlotStyle({
  slot: "console-day-lanes-empty",
  as: "part",
  base: "sticky left-0 flex w-full items-center justify-center p-8",
  variants: {},
  defaultVariants: {},
});

/** The small word over a lane's mark. */
export const dayLaneLeadStyle = defineSlotStyle({
  slot: "console-day-lane-lead",
  as: "part",
  base: "text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** A lane's name with the marks beside it. */
export const dayLaneWhoStyle = defineSlotStyle({
  slot: "console-day-lane-who",
  as: "part",
  base: "flex min-w-0 items-center gap-1",
  variants: {},
  defaultVariants: {},
});
