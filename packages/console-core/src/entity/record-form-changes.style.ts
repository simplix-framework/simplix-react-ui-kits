import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The wrapper of a field while it stands marked: the amount's box, or the group of an amount and
 * its unit, takes the mark's colour. An erring input is already red through `aria-invalid`.
 */
export const recordFieldMarkStyle = defineSlotStyle({
  slot: "console-record-field",
  as: "part",
  base: "",
  variants: {
    mark: {
      changed: "[&_[data-slot=number-input]]:border-(--change) [&_[data-slot=console-unit-number]]:border-(--change)",
      reserved: "[&_[data-slot=number-input]]:border-warning [&_[data-slot=console-unit-number]]:border-warning",
      error: "",
    },
  },
  defaultVariants: {},
});

/** The amount a field held when the form opened, struck through, with an arrow to the value now. */
export const fieldPreviousStyle = defineSlotStyle({
  slot: "console-field-previous",
  base: "inline-flex items-center gap-1.5 whitespace-nowrap px-2 text-sm tabular-nums text-foreground/70 [&_del]:decoration-muted-foreground [&_[aria-hidden]]:font-bold [&_[aria-hidden]]:text-(--change)",
  variants: {},
  defaultVariants: {},
});
