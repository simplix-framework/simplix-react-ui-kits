import { defineSlotStyle } from "@simplix-react/ui/design";

/** An amount and its unit as one bordered group; the amount's own border is taken off inside it. */
export const unitNumberStyle = defineSlotStyle({
  slot: "console-unit-number",
  base: "inline-flex items-stretch rounded-md border border-input bg-background focus-within:border-foreground focus-within:shadow-[var(--focus-halo)] has-[[aria-invalid=true]]:border-destructive has-[:disabled]:bg-muted [&_[data-slot=number-input]]:border-0 [&_[data-slot=number-input]]:shadow-none",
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
