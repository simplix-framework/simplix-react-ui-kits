import { defineSlotStyle } from "@simplix-react/ui/design";

/** The round button beside a field's name; it takes the alert tone while its field shows an error. */
export const fieldInfoStyle = defineSlotStyle({
  slot: "console-field-info",
  as: "part",
  base: "rounded-full border-(--border-strong) text-muted-foreground",
  variants: { alerted: { true: "border-destructive text-destructive" } },
  defaultVariants: {},
});

/** What the button opens: the text over the checks. */
export const fieldInfoBodyStyle = defineSlotStyle({
  slot: "console-field-info-body",
  as: "part",
  base: "flex max-w-72 flex-col gap-2 text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** One check: its mark at the start, coloured by the state. */
export const fieldInfoCheckStyle = defineSlotStyle({
  slot: "console-field-info-check",
  base: "flex items-start gap-1.5 text-foreground [&>[aria-hidden=true]]:shrink-0",
  variants: {
    state: {
      met: "[&>[aria-hidden=true]]:text-success",
      unmet: "[&>[aria-hidden=true]]:text-destructive",
      warning: "[&>[aria-hidden=true]]:text-warning",
    },
  },
  defaultVariants: {},
});
