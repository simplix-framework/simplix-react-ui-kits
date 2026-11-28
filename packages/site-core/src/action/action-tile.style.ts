import { defineSlotStyle } from "@simplix-react/ui/design";

/** Tiles one under the other. */
export const siteActionTilesStyle = defineSlotStyle({
  slot: "site-action-tiles",
  base: "flex min-w-0 flex-col gap-2.5",
  variants: {},
  defaultVariants: {},
});

/** A choice that goes on at once, pressed as a whole: on the accent's soft ground once it was made. */
export const siteActionTileStyle = defineSlotStyle({
  slot: "site-action-tile",
  base:
    "flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-(--site-radius-lg) border px-3.5 py-3 text-left font-(family-name:--site-font-sans) text-(--site-ink) outline-none transition-colors duration-(--site-duration-fast) ease-(--site-ease) focus-visible:shadow-[var(--site-focus-ring)] disabled:cursor-not-allowed disabled:opacity-(--site-dim)",
  variants: {
    pressed: {
      true: "border-(--site-accent) bg-(--site-accent-soft)",
      false: "border-(--site-line) bg-(--site-surface) hover:border-(--site-control-line)",
    },
  },
  defaultVariants: { pressed: false },
});

/** The glyph before a tile's words. */
export const siteActionTileIconStyle = defineSlotStyle({
  slot: "site-action-tile-icon",
  base: "inline-grid shrink-0 place-items-center text-(--site-accent-text) [&_svg]:size-6",
  variants: {},
  defaultVariants: {},
});

/** A tile's title over what it is for. */
export const siteActionTileWordsStyle = defineSlotStyle({
  slot: "site-action-tile-words",
  base: "flex min-w-0 flex-1 flex-col gap-0.5",
  variants: {},
  defaultVariants: {},
});

/** A tile's title. */
export const siteActionTileTitleStyle = defineSlotStyle({
  slot: "site-action-tile-title",
  base: "min-w-0 text-(length:--site-fs-body-pane) leading-(--site-lh-body-pane) font-(--site-fw-strong)",
  variants: {},
  defaultVariants: {},
});

/** What a tile is for, muted. */
export const siteActionTileBodyStyle = defineSlotStyle({
  slot: "site-action-tile-body",
  base: "min-w-0 text-(length:--site-fs-caption) leading-(--site-lh-caption) font-(--site-fw-caption) text-(--site-ink-muted)",
  variants: {},
  defaultVariants: {},
});

/** The glyph at a tile's end that says it leads on. */
export const siteActionTileTrailStyle = defineSlotStyle({
  slot: "site-action-tile-trail",
  base: "inline-grid shrink-0 place-items-center text-(--site-ink-muted) [&_svg]:size-5",
  variants: {},
  defaultVariants: {},
});
