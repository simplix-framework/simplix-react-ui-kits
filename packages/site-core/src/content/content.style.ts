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

/** The place of a video that cannot be played: the player's 16:9 frame on the sunken ground, the mark in its middle. */
export const siteMediaFailedStyle = defineSlotStyle({
  slot: "site-media-failed",
  base:
    "flex aspect-video min-w-0 items-center justify-center rounded-(--site-radius-md) border border-(--site-line) bg-(--site-surface-sunken) text-(--site-ink-muted) [&_svg]:size-8",
  variants: {},
  defaultVariants: {},
});

/** How far a video or a course was seen: the bar, then its words. */
export const siteMediaProgressStyle = defineSlotStyle({
  slot: "site-media-progress",
  base: "flex min-w-0 items-center gap-3",
  variants: {},
  defaultVariants: {},
});

/** The track of {@link siteMediaProgressStyle}. */
export const siteMediaProgressTrackStyle = defineSlotStyle({
  slot: "site-media-progress-track",
  base: "relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-(--site-radius-full) bg-(--site-surface-sunken)",
  variants: {},
  defaultVariants: {},
});

/** The seen share of the track. */
export const siteMediaProgressFillStyle = defineSlotStyle({
  slot: "site-media-progress-fill",
  base: "absolute inset-y-0 left-0 rounded-(--site-radius-full) bg-(--site-accent) transition-[width] duration-(--site-duration-base) ease-(--site-ease)",
  variants: {},
  defaultVariants: {},
});

/** The words beside the track ("Progress 40%"). */
export const siteMediaProgressLabelStyle = defineSlotStyle({
  slot: "site-media-progress-label",
  base: "shrink-0 text-(length:--site-fs-caption) leading-(--site-lh-caption) font-(--site-fw-caption) text-(--site-ink-muted)",
  variants: {},
  defaultVariants: {},
});
