import { defineSlotStyle } from "@simplix-react/ui/design";

/** The box of the line over a kept answer: the room it keeps where the parts around it keep none. */
export const keptReadStyle = defineSlotStyle({
  slot: "console-kept-read",
  as: "part",
  base: "min-w-0",
  variants: {
    place: { between: "", over: "pb-2.5", card: "px-3 pb-2.5" },
  },
  defaultVariants: { place: "between" },
});
