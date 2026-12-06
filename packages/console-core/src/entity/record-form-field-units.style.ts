import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * An amount and its unit as one bordered group; the amount's own border is taken off inside it.
 *
 * <p>The group is as wide as its parts (`w-fit`): the field around it is a column that stretches
 * its children to the widest of them, the hint under the group included. The amount keeps room
 * for four digits whatever its bounds say: the framework's typing field is `min-w-0 shrink`, so in
 * a group narrower than its parts it was the one part that gave way.
 */
export const unitNumberStyle = defineSlotStyle({
  slot: "console-unit-number",
  base: "inline-flex w-fit items-stretch [&_[data-slot=number-input-field]]:min-w-10 rounded-md border border-input bg-background focus-within:border-foreground focus-within:shadow-[var(--focus-halo)] has-[[aria-invalid=true]]:border-destructive has-[:disabled]:bg-muted [&_[data-slot=number-input]]:border-0 [&_[data-slot=number-input]]:shadow-none",
  variants: {},
  defaultVariants: {},
});

/** The select of the unit, joined to the amount by a rule on its left. */
export const unitSelectStyle = defineSlotStyle({
  slot: "console-unit-select",
  as: "part",
  base: "border-0 border-l border-input rounded-none rounded-r-md bg-transparent text-xs",
  variants: {},
  defaultVariants: {},
});

/**
 * The unit's select stacked in one grid cell with a hidden native select of every option, so the
 * cell is as wide as the longest option and the select (`w-full` in the framework) fills that and
 * no more. It does not shrink, so the amount beside it is the part that answers to a narrow group.
 */
export const unitSelectBoxStyle = defineSlotStyle({
  slot: "console-unit-select-box",
  base: "inline-grid shrink-0 [&>*]:col-start-1 [&>*]:row-start-1",
  variants: {},
  defaultVariants: {},
});

/** The hidden measure of the unit: the trigger's font, its rule on the left and its padding with room for the chevron. */
export const unitSelectMeasureStyle = defineSlotStyle({
  slot: "console-unit-select-measure",
  base: "invisible h-7 appearance-none border-0 border-l bg-transparent pl-2 pr-6 text-xs",
  variants: {},
  defaultVariants: {},
});
