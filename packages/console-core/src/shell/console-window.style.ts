import { defineSlotStyle } from "@simplix-react/ui/design";
/** The console's window: the whole viewport the shell fills. */
export const consoleWindowStyle = defineSlotStyle({
  slot: "console-window",
  as: "part",
  base: "bg-background",
  variants: {},
  defaultVariants: {},
});

/** The window under its top bar: the box whatever floats over the screens is placed in. */
export const consoleWindowBodyStyle = defineSlotStyle({
  slot: "console-window-body",
  as: "part",
  base: "relative",
  variants: {},
  defaultVariants: {},
});
