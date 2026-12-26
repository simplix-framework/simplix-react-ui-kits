import { defineSlotStyle } from "@simplix-react/ui/design";

/** The frame of a section's settings rows; it is the container the rows' columns answer to. */
export const settingRowsStyle = defineSlotStyle({
  slot: "console-setting-rows",
  base: "@container flex flex-col",
  variants: {},
  defaultVariants: {},
});

/** One settings row: name, covers and input in three columns where the frame is wide, two from a medium frame, one below. */
export const settingRowStyle = defineSlotStyle({
  slot: "console-setting-row",
  base: "grid gap-x-6 gap-y-1.5 border-t border-border px-4 py-3 first:border-t-0 @xl:grid-cols-2 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,20rem)]",
  variants: {
    mark: {
      changed: "bg-info/10 shadow-[var(--shadow-row-changed)]",
      reserved: "bg-warning/10 shadow-[var(--shadow-row-reserved)]",
      error: "bg-destructive/10 shadow-[var(--shadow-row-error)]",
    },
  },
  defaultVariants: {},
});

/** The name of the setting with its facts under it. */
export const settingRowNameStyle = defineSlotStyle({
  slot: "console-setting-row-name",
  base: "flex flex-col gap-1 text-sm font-medium @xl:col-start-1",
  variants: {},
  defaultVariants: {},
});

/** The name with the field's info button right after it. */
export const settingRowNameLineStyle = defineSlotStyle({
  slot: "console-setting-row-name-line",
  base: "flex items-center gap-1.5",
  variants: {},
  defaultVariants: {},
});

/**
 * The facts under the name, each a caption and its value. The caption keeps its own width: a
 * flex child shrinks to its narrowest, and Korean text breaks between any two syllables, so a
 * short caption broke onto two lines beside a long value. The value wraps instead.
 */
export const settingRowFactsStyle = defineSlotStyle({
  slot: "console-setting-row-facts",
  base: "text-xs font-normal text-muted-foreground [&_dd]:min-w-0 [&_dd]:text-foreground [&_div]:flex [&_div]:gap-1 [&_dt]:shrink-0",
  variants: {},
  defaultVariants: {},
});

/** What the setting covers, one item per line behind a small dot, which stands on the first line of an item that wraps. */
export const settingRowCoversStyle = defineSlotStyle({
  slot: "console-setting-row-covers",
  base: "flex flex-col gap-0.5 text-sm text-muted-foreground [&_li]:flex [&_li]:items-start [&_li]:gap-2 [&_li]:before:mt-[calc((1lh-0.25rem)/2)] [&_li]:before:size-1 [&_li]:before:shrink-0 [&_li]:before:rounded-full [&_li]:before:bg-(--border-strong) [&_li]:before:content-[''] @xl:col-start-1 @3xl:col-start-2 @3xl:row-start-1",
  variants: {},
  defaultVariants: {},
});

/**
 * The input, at the start of its column and at the end of the row from a wide frame.
 *
 * <p>The field fills the column, so it is as wide in every row and its hint wraps inside it; a
 * field left at its own width followed the width of its hint. From a wide frame its control sits
 * at the column's end, so the controls of the rows line up on their right edge. A number box keeps
 * room for four digits, whatever its bounds say.
 */
export const settingRowInputStyle = defineSlotStyle({
  slot: "console-setting-row-input",
  base: "flex items-start [&>*]:min-w-0 [&>*]:flex-1 [&_[data-slot=number-input-field]]:min-w-10 @xl:col-start-2 @xl:row-span-2 @xl:row-start-1 @3xl:col-start-3 @3xl:row-span-1 @3xl:[&_[data-slot=field-wrapper]]:items-end",
  variants: {},
  defaultVariants: {},
});
