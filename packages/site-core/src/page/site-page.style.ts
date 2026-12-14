import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The page column: centred, no wider than the wide tier, its regions one gap apart. A narrow page
 * keeps a smaller side room so the content gets the width. `rhythm="spaced"` spaces the parts under a
 * band that holds the page's head (the help centre's search); `open` spaces the sections of a
 * marketing page further apart, under a hero.
 */
export const sitePageStyle = defineSlotStyle({
  slot: "site-page",
  base: "mx-auto flex w-full min-w-0 flex-col px-6 @max-page-narrow/page:px-4",
  variants: {
    // How wide the column grows: the wide tier for a page of sections, a narrower tier for a page
    // that is one column of fields or rows on every window (a flow made for a phone).
    width: {
      wide: "max-w-(--site-page-wide)",
      medium: "max-w-(--site-page-medium)",
      narrow: "max-w-(--site-page-narrow)",
    },
    rhythm: {
      page: "gap-5 py-8 @max-page-narrow/page:py-5",
      spaced: "gap-6 py-8",
      open: "gap-8 py-10",
      steps: "gap-4 py-8 @max-page-narrow/page:py-5",
      done: "items-center gap-5 py-16 text-center @max-page-narrow/page:py-5",
    },
  },
  defaultVariants: { rhythm: "page", width: "wide" },
});

/** The page's head: an optional eyebrow, the title and the lede. */
export const sitePageHeadStyle = defineSlotStyle({
  slot: "site-page-head",
  base: "flex min-w-0 flex-col gap-1.5",
  variants: {},
  defaultVariants: {},
});

/** A short line above the title naming the page's group. */
export const sitePageEyebrowStyle = defineSlotStyle({
  slot: "site-page-eyebrow",
  base: "text-(length:--site-fs-label) leading-(--site-lh-label) font-(--site-fw-strong) tracking-(--site-tracking-label) text-(--site-ink-muted) uppercase",
  variants: {},
  defaultVariants: {},
});

/** The page's title, in the display family. */
export const sitePageTitleStyle = defineSlotStyle({
  slot: "site-page-title",
  base:
    "m-0 text-balance font-(family-name:--site-font-display) text-(length:--site-fs-title) leading-(--site-lh-title) font-(--site-fw-title) tracking-(--site-tracking-display)",
  variants: {},
  defaultVariants: {},
});

/** The sentence under the title saying what the page is for. */
export const sitePageLedeStyle = defineSlotStyle({
  slot: "site-page-lede",
  base: "m-0 text-(length:--site-fs-body) leading-(--site-lh-body) text-(--site-ink-muted)",
  variants: {},
  defaultVariants: {},
});

/** A section of a page: its heading, an optional lede, then its body. */
export const siteSectionStyle = defineSlotStyle({
  slot: "site-section",
  base: "flex min-w-0 flex-col gap-2",
  variants: {},
  defaultVariants: {},
});

/**
 * A section's heading. `size="md"` is a plain heading in the text family; `lg` opens a part of the
 * page in the display family, as a set of offers below the plans does.
 */
export const siteSectionHeadingStyle = defineSlotStyle({
  slot: "site-section-heading",
  base: "m-0",
  variants: {
    size: {
      md: "text-(length:--site-fs-subheading) leading-(--site-lh-subheading) font-(--site-fw-strong)",
      lg: "font-(family-name:--site-font-display) text-(length:--site-fs-headline) leading-(--site-lh-headline) font-(--site-fw-title) tracking-(--site-tracking-display)",
    },
  },
  defaultVariants: { size: "md" },
});

/** The sentence under a section's heading. */
export const siteSectionLedeStyle = defineSlotStyle({
  slot: "site-section-lede",
  base: "m-0 text-(length:--site-fs-body-pane) leading-(--site-lh-body-pane) text-(--site-ink-muted)",
  variants: {},
  defaultVariants: {},
});

/** The trail from the site's top to the page shown. */
export const siteBreadcrumbStyle = defineSlotStyle({
  slot: "site-breadcrumb",
  base: "flex min-w-0 flex-wrap items-center gap-1.5 text-(length:--site-fs-caption) leading-(--site-lh-caption) font-(--site-fw-caption) text-(--site-ink-muted)",
  variants: {},
  defaultVariants: {},
});

/** The trail's list, one row that wraps. */
export const siteBreadcrumbListStyle = defineSlotStyle({
  slot: "site-breadcrumb-list",
  base: "m-0 flex min-w-0 list-none flex-wrap items-center gap-1.5 p-0",
  variants: {},
  defaultVariants: {},
});

/** One step of the trail; the page shown is the last, in full ink. */
export const siteBreadcrumbItemStyle = defineSlotStyle({
  slot: "site-breadcrumb-item",
  base: "flex min-w-0 items-center",
  variants: {
    current: {
      true: "",
      false: "",
    },
  },
  defaultVariants: { current: false },
});

/** A step's link to the page it names. */
export const siteBreadcrumbLinkStyle = defineSlotStyle({
  slot: "site-breadcrumb-link",
  base:
    "cursor-pointer rounded-(--site-radius-xs) font-(--site-fw-base) text-inherit no-underline underline-offset-2 outline-none hover:underline focus-visible:shadow-[var(--site-focus-ring)]",
  variants: {},
  defaultVariants: {},
});

/** The mark between two steps. */
export const siteBreadcrumbSeparatorStyle = defineSlotStyle({
  slot: "site-breadcrumb-separator",
  base: "flex items-center text-(--site-ink-muted) [&_svg]:size-3",
  variants: {},
  defaultVariants: {},
});

/**
 * The card most page parts stand on: a hairline box on the surface with its content one gap apart.
 * Parts that are cards draw their own slot with this ground, so a region can be found by its slot. A
 * class that changes what the ground sets (its direction, its outline) is never appended to it in the
 * same base, where the stylesheet's order and not the class order decides; it goes in a variant.
 */
export const SITE_CARD_GROUND = "gap-3 rounded-(--site-radius-xl) border border-(--site-line) bg-(--site-surface) px-4 py-3.5";
/** The card with its content one under the other. */
export const SITE_CARD = `flex min-w-0 flex-col ${SITE_CARD_GROUND}`;

/** A status in one to three words, on its tone's soft ground (`voice` for something of the reader's own voice); `dot` adds a still dot in the tone's colour. */
export const siteChipStyle = defineSlotStyle({
  slot: "site-chip",
  base:
    "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-(--site-radius-full) px-2 font-(family-name:--site-font-sans) text-(length:--site-fs-label) leading-none font-(--site-fw-strong) tracking-(--site-tracking-label)",
  variants: {
    tone: {
      neutral: "bg-(--site-surface-sunken) text-(--site-ink-muted)",
      accent: "bg-(--site-accent-soft) text-(--site-accent-text)",
      good: "bg-(--site-good-soft) text-(--site-good)",
      warn: "bg-(--site-warn-soft) text-(--site-warn)",
      bad: "bg-(--site-bad-soft) text-(--site-bad)",
      voice: "bg-(--site-voice-soft) text-(--site-voice-text)",
    },
  },
  defaultVariants: { tone: "neutral" },
});

/** The dot of a chip, in the chip's colour. */
export const siteChipDotStyle = defineSlotStyle({
  slot: "site-chip-dot",
  base: "block size-1.5 shrink-0 rounded-(--site-radius-full) bg-current",
  variants: {},
  defaultVariants: {},
});

/**
 * A ring that turns while something runs: small and in the words' colour beside a line, large and in
 * the accent inside a page's round mark while the page waits for its answer.
 */
export const siteSpinnerStyle = defineSlotStyle({
  slot: "site-spinner",
  base: "inline-block shrink-0 animate-spin rounded-(--site-radius-full) border-2 motion-reduce:animate-none",
  variants: {
    size: {
      sm: "size-3 border-current border-r-transparent",
      lg: "size-6 border-(--site-accent) border-t-transparent",
    },
  },
  defaultVariants: { size: "sm" },
});

/**
 * The place of something still being read: a shape in the hairline grey, in the size of what will
 * stand there (a line of text, a title, a block or a round mark), pulsing unless the reader asked for
 * less motion. `width` shortens a line or a block so a group of them reads as a paragraph.
 */
export const siteSkeletonStyle = defineSlotStyle({
  slot: "site-skeleton",
  base: "block shrink-0 animate-pulse bg-(--site-line) motion-reduce:animate-none",
  variants: {
    shape: {
      line: "h-3.5 rounded-(--site-radius-xs)",
      title: "h-7 rounded-(--site-radius-sm)",
      block: "h-24 rounded-(--site-radius-lg)",
      round: "size-10 rounded-(--site-radius-full)",
    },
    width: {
      full: "w-full",
      wide: "w-3/4",
      half: "w-1/2",
      narrow: "w-1/3",
    },
  },
  defaultVariants: { shape: "line" },
});

/** The shapes of one waiting part, a column one gap apart, read out as one status. */
export const siteSkeletonGroupStyle = defineSlotStyle({
  slot: "site-skeleton-group",
  base: "flex min-w-0 flex-col gap-3",
  variants: {},
  defaultVariants: {},
});

/** A small muted line under a part: where to go next, what to do if stuck. */
export const siteCaptionStyle = defineSlotStyle({
  slot: "site-caption",
  base: "m-0 text-(length:--site-fs-caption) leading-(--site-lh-caption) font-(--site-fw-caption) text-(--site-ink-muted)",
  variants: {},
  defaultVariants: {},
});

/** Words read only by a screen reader: a status line that speaks each change. */
export const siteLiveStyle = defineSlotStyle({
  slot: "site-live",
  base: "sr-only",
  variants: {},
  defaultVariants: {},
});

/** A small badge in a tone with its glyph, such as a draft mark beside a title. */
export const siteBadgeStyle = defineSlotStyle({
  slot: "site-badge",
  base:
    "inline-flex items-center gap-1 rounded-(--site-radius-full) px-2 py-0.5 text-(length:--site-fs-label) leading-(--site-lh-label) font-(--site-fw-strong) tracking-(--site-tracking-label) [&_svg]:size-3",
  variants: {
    tone: {
      neutral: "bg-(--site-surface-sunken) text-(--site-ink-muted)",
      warn: "bg-(--site-warn-soft) text-(--site-warn)",
    },
  },
  defaultVariants: { tone: "neutral" },
});

/**
 * An action written as a link inside text. `link` is the accent's words, underlined under the pointer
 * (another step, a document); `inline` stays underlined and takes the soft ground under the pointer,
 * inside a sentence of muted words; `muted` is underlined muted words that darken under the pointer
 * (a way back, a view of a document beside a consent). The words are as small as the text they stand
 * in, so the area that takes a press is widened under them to the smallest target a finger hits,
 * centred on the words and drawn as nothing.
 */
export const siteTextActionStyle = defineSlotStyle({
  slot: "site-text-action",
  base:
    "relative cursor-pointer rounded-(--site-radius-xs) border-0 bg-transparent p-0 text-left font-(family-name:--site-font-sans) underline-offset-2 outline-none transition-colors duration-(--site-duration-fast) ease-(--site-ease) focus-visible:shadow-[var(--site-focus-ring)] disabled:cursor-not-allowed disabled:text-(--site-ink-muted) disabled:no-underline after:absolute after:top-1/2 after:left-1/2 after:h-full after:min-h-6 after:w-full after:min-w-6 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']",
  variants: {
    kind: {
      link: "font-(--site-fw-strong) text-(--site-accent-text) no-underline hover:underline",
      inline: "font-(--site-fw-strong) text-(--site-accent-text) underline hover:bg-(--site-accent-soft)",
      muted: "text-(--site-ink-muted) underline hover:text-(--site-ink)",
    },
  },
  defaultVariants: { kind: "link" },
});
