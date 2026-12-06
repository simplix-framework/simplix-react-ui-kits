import { defineSlotStyle } from "@simplix-react/ui/design";

/** The track a target bar is drawn on. */
export const targetTrackStyle = defineSlotStyle({
  slot: "console-target-track",
  base: "rounded-full bg-muted",
  variants: {
    // Declared without a default: only the comparison markup asks for it.
    framed: { true: "relative h-2 w-full overflow-hidden" },
  },
  defaultVariants: {},
});

/** The fill of a target bar; it is drawn in the primary colour once the target is reached. */
export const targetFillStyle = defineSlotStyle({
  slot: "console-target-fill",
  base: "rounded-full",
  variants: {
    reached: { true: "bg-primary", false: "bg-muted-foreground/60" },
    // After `reached` so that a tone wins over the reached look; no default.
    tone: { changed: "bg-(--change)", error: "bg-destructive" },
  },
  defaultVariants: { reached: false },
});

/** The rule marking the target on the track. */
export const targetMarkStyle = defineSlotStyle({
  slot: "console-target-mark",
  base: "bg-foreground",
  variants: {},
  defaultVariants: {},
});

/** The column that holds the legend and the rows of a target bar drawn on the comparison markup. */
export const targetBarsStyle = defineSlotStyle({
  slot: "console-target-bars",
  base: "flex flex-col gap-2",
  variants: {},
  defaultVariants: {},
});

/** The key of a target bar's swatches, drawn once above its rows. */
export const targetLegendStyle = defineSlotStyle({
  slot: "console-target-legend",
  base: "flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The swatch beside a legend entry. */
export const targetSwatchStyle = defineSlotStyle({
  slot: "console-target-swatch",
  base: "inline-block size-2.5 rounded-sm me-1.5 align-middle",
  variants: {
    kind: { value: "bg-primary", target: "bg-foreground", changed: "bg-(--change)" },
  },
  defaultVariants: {},
});

/** One row of a target bar drawn on the comparison markup: label, track and figures. */
export const targetRowStyle = defineSlotStyle({
  slot: "console-target-row",
  base: "",
  variants: {
    layout: {
      stacked:
        "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 [&>[role=img]]:col-span-2 [&>[role=img]]:row-start-2",
      inline: "grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto] items-center gap-x-3",
    },
    tone: {
      changed: "rounded-md bg-info/10",
      error: "rounded-md bg-destructive/10 [&_[data-slot=console-target-label]]:font-medium",
    },
  },
  defaultVariants: {},
});

/** The label of a row on the comparison markup. */
export const targetLabelStyle = defineSlotStyle({
  slot: "console-target-label",
  base: "min-w-0 truncate text-sm",
  variants: {},
  defaultVariants: {},
});

/** The figures of a row on the comparison markup. */
export const targetFiguresStyle = defineSlotStyle({
  slot: "console-target-figures",
  base: "text-xs tabular-nums text-muted-foreground [&_del]:decoration-muted-foreground [&_b]:font-semibold [&_b]:text-foreground",
  variants: {},
  defaultVariants: {},
});

/** The move from the old figure to the new one. */
export const targetDeltaStyle = defineSlotStyle({
  slot: "console-target-delta",
  base: "text-xs font-bold text-(--change)",
  variants: {},
  defaultVariants: {},
});
