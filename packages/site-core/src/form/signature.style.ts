import { defineSlotStyle } from "@simplix-react/ui/design";

/** The frame a signature is written in. */
export const siteSignatureStyle = defineSlotStyle({
  slot: "site-signature",
  base: "min-w-0 overflow-hidden rounded-(--site-radius-md) border border-(--site-control-line) bg-(--site-surface)",
  variants: {},
  defaultVariants: {},
});
