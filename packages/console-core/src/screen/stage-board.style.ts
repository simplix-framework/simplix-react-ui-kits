import { defineSlotStyle } from "@simplix-react/ui/design";

/** The row of stage columns; it keeps a least width and its frame scrolls sideways under that. */
export const stageBoardStyle = defineSlotStyle({
  slot: "console-stage-board",
  base: "m-0 min-w-240 gap-x-3 px-5 py-4",
  variants: {},
  defaultVariants: {},
});

/** One stage: its band over its cards. */
export const stageColumnStyle = defineSlotStyle({
  slot: "console-stage-column",
  base: "gap-2",
  variants: {},
  defaultVariants: {},
});

/**
 * The band that names a stage and counts it. The shade deepens along the flow and the last stage
 * takes the accent, the one strong colour on the board.
 */
export const stageBandStyle = defineSlotStyle({
  slot: "console-stage-band",
  base: "h-10 gap-2",
  variants: {
    shade: {
      "1": "bg-muted-foreground/15 text-foreground",
      "2": "bg-muted-foreground/25 text-foreground",
      "3": "bg-muted-foreground/40 text-foreground",
      end: "bg-primary text-primary-foreground",
    },
    place: {
      first: "stage-arrow-first pl-3.5 pr-10",
      middle: "stage-arrow pl-8 pr-10",
      last: "stage-arrow-last pl-8 pr-4",
      only: "rounded-md px-3.5",
    },
  },
  defaultVariants: { shade: "1", place: "middle" },
});

/** The stage's name on its band. */
export const stageBandTitleStyle = defineSlotStyle({
  slot: "console-stage-band-title",
  base: "m-0 text-sm font-semibold leading-5",
  variants: {},
  defaultVariants: {},
});

/** How many stand in the stage; a count that changed a moment ago rolls in once. */
export const stageBandCountStyle = defineSlotStyle({
  slot: "console-stage-band-count",
  base: "text-base font-bold leading-6 tabular-nums",
  variants: { rolled: { true: "motion-safe:animate-ticker-flip", false: "" } },
  defaultVariants: { rolled: false },
});

/** The whole of the stage, after a count that is a part of it. */
export const stageBandOfStyle = defineSlotStyle({
  slot: "console-stage-band-of",
  base: "text-sm opacity-75",
  variants: {},
  defaultVariants: {},
});

/** The ground the stage's cards lie on; its top edge follows the band's shade. */
export const stageListStyle = defineSlotStyle({
  slot: "console-stage-list",
  base: "m-0 min-h-55 gap-2.5 rounded-lg border p-2.5",
  variants: {
    shade: {
      "1": "border-t-muted-foreground/30 bg-muted/40",
      "2": "border-t-muted-foreground/50 bg-muted/40",
      "3": "bg-muted/40",
      end: "border-t-foreground bg-muted",
    },
  },
  defaultVariants: { shade: "1" },
});

/** The line of a stage nothing stands in. */
export const stageEmptyStyle = defineSlotStyle({
  slot: "console-stage-empty",
  base: "px-2 py-5 text-center text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The last item of a stage that holds more than it lists: the notice and the way to the rest. */
export const stageFootStyle = defineSlotStyle({
  slot: "console-stage-foot",
  base: "gap-2 px-2 py-3 text-center text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** One item on the board. */
export const stageCardStyle = defineSlotStyle({
  slot: "console-stage-card",
  base: "gap-1 rounded-lg border border-l-3 bg-card p-3 text-left text-sm text-foreground hover:shadow-md",
  variants: {
    /** Something on the item waits to be done: the left edge says so. */
    alert: { true: "border-l-warning", false: "" },
    /** The item is the one open over the board. */
    selected: { true: "border-primary ring-1 ring-primary", false: "" },
    /** The item changed stage a moment ago. */
    moved: { true: "border-foreground motion-safe:animate-live-flash", false: "" },
  },
  defaultVariants: { alert: false, selected: false, moved: false },
});

/** The frame of a card the chosen view leaves out: in place, faded. */
export const stageCardFrameStyle = defineSlotStyle({
  slot: "console-stage-card-frame",
  base: "transition-opacity",
  variants: { dimmed: { true: "opacity-45", false: "" } },
  defaultVariants: { dimmed: false },
});

/** The mark of an item that changed stage a moment ago. */
export const stageCardMovedStyle = defineSlotStyle({
  slot: "console-stage-card-moved",
  base: "rounded-sm bg-muted px-1.5 text-xs font-semibold leading-4",
  variants: {},
  defaultVariants: {},
});

/** The card's first line: what the item is called, and when it is due at the end. */
export const stageCardHeadStyle = defineSlotStyle({
  slot: "console-stage-card-head",
  base: "gap-1",
  variants: {},
  defaultVariants: {},
});

/** What the item is called. */
export const stageCardTitleStyle = defineSlotStyle({
  slot: "console-stage-card-title",
  base: "text-base font-bold leading-5",
  variants: {},
  defaultVariants: {},
});

/** How many more the item holds beside the one it is called by. */
export const stageCardMoreStyle = defineSlotStyle({
  slot: "console-stage-card-more",
  base: "rounded-sm bg-muted px-1.5 text-xs font-semibold",
  variants: {},
  defaultVariants: {},
});

/** When the item is due; strong where that is what makes it pressing. */
export const stageCardWhenStyle = defineSlotStyle({
  slot: "console-stage-card-when",
  base: "ml-auto text-xs leading-5 tabular-nums",
  variants: { strong: { true: "font-bold text-foreground", false: "text-muted-foreground" } },
  defaultVariants: { strong: false },
});

/** The line under the title: whom the item belongs to. */
export const stageCardSubStyle = defineSlotStyle({
  slot: "console-stage-card-sub",
  base: "gap-1 text-xs font-medium text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The card's last line: what the item is about. */
export const stageCardNoteStyle = defineSlotStyle({
  slot: "console-stage-card-note",
  base: "text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The strip of the items to look at first, over the board. */
export const stagePriorityStyle = defineSlotStyle({
  slot: "console-stage-priority",
  base: "gap-x-4 gap-y-2 rounded-lg border bg-card px-4 py-3",
  variants: {},
  defaultVariants: {},
});

/** The strip's title, with how many there are. */
export const stagePriorityTitleStyle = defineSlotStyle({
  slot: "console-stage-priority-title",
  base: "m-0 text-sm font-bold",
  variants: {},
  defaultVariants: {},
});

/** The strip's items, wrapping at their own width. */
export const stagePriorityListStyle = defineSlotStyle({
  slot: "console-stage-priority-list",
  base: "m-0 gap-2 p-0",
  variants: {},
  defaultVariants: {},
});

/** One item of the strip, or the press that shows the rest. */
export const stagePriorityItemStyle = defineSlotStyle({
  slot: "console-stage-priority-item",
  base: "h-9 gap-2 rounded-full border bg-card px-3 text-sm hover:bg-muted",
  variants: { quiet: { true: "text-muted-foreground", false: "" } },
  defaultVariants: { quiet: false },
});

/** The strip's line when nothing is pressing. */
export const stagePriorityNoneStyle = defineSlotStyle({
  slot: "console-stage-priority-none",
  base: "text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});
