import { defineSlotStyle } from "@simplix-react/ui/design";

/** A formatted body a person wrote (the words of a document, a course's description), in the reading size. */
export const siteContentBodyStyle = defineSlotStyle({
  slot: "site-content-body",
  base: "min-w-0 text-(length:--site-fs-notes) leading-(--site-lh-notes) font-(--site-fw-base) text-(--site-ink)",
  variants: {},
  defaultVariants: {},
});

/** A frame a long body scrolls inside: `sm` holds a notice of a few paragraphs, `md` a document. */
export const siteScrollFrameStyle = defineSlotStyle({
  slot: "site-scroll-frame",
  base:
    "min-w-0 overflow-y-auto rounded-(--site-radius-md) border border-(--site-line) bg-(--site-surface) px-3 py-2.5 outline-none focus-visible:shadow-[var(--site-focus-ring)]",
  variants: {
    size: {
      sm: "max-h-60",
      md: "max-h-80",
    },
  },
  defaultVariants: { size: "md" },
});

/** The frame of a video or an embedded page. */
export const siteMediaStyle = defineSlotStyle({
  slot: "site-media",
  base: "min-w-0 overflow-hidden rounded-(--site-radius-md) border border-(--site-line) bg-(--site-surface)",
  variants: {},
  defaultVariants: {},
});
