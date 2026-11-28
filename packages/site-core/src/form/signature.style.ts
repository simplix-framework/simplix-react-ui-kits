import { defineSlotStyle } from "@simplix-react/ui/design";

/** The frame a signature is written in. */
export const siteSignatureStyle = defineSlotStyle({
  slot: "site-signature",
  base: "min-w-0 overflow-hidden rounded-(--site-radius-md) border border-(--site-control-line) bg-(--site-surface)",
  variants: {},
  defaultVariants: {},
});

/**
 * A signature that was given: its picture across the frame. The picture carries its own paper (the
 * pad fills a white ground before it draws), so the frame adds no ground of its own.
 */
export const siteSignatureImageStyle = defineSlotStyle({
  slot: "site-signature-image",
  base: "min-w-0 overflow-hidden rounded-(--site-radius-md) border border-(--site-line) [&>img]:block [&>img]:h-auto [&>img]:w-full",
  variants: {},
  defaultVariants: {},
});
