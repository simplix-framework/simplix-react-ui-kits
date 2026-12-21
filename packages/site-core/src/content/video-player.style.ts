import { defineSlotStyle } from "@simplix-react/ui/design";

// The course video player draws on its own dark ground in every scheme. Its sizes follow its own
// width, not the page's: the root is the `player` container, and below the narrow page tier the
// parts take the phone sizes (a 44px touch target stays the floor of every button).

/** The player: the container its parts measure, and the element full screen shows. */
export const siteVideoPlayerStyle = defineSlotStyle({
  slot: "site-video-player",
  base: "@container/player relative w-full min-w-0",
  variants: {
    fullscreen: {
      true: "flex h-full flex-col bg-(--site-player-stage)",
      false: "",
    },
  },
  defaultVariants: { fullscreen: false },
});

/** The player's frame: the video above, the dock below it, on the dock's ground with a hairline ring. */
export const siteVideoPlayerFrameStyle = defineSlotStyle({
  slot: "site-video-player-frame",
  base:
    "flex w-full min-w-0 flex-col overflow-hidden rounded-(--site-radius-2xl) bg-(--site-player-dock) font-(family-name:--site-font-sans) text-(--site-player-ink) shadow-[var(--site-player-shadow)] @max-page-narrow/player:rounded-(--site-radius-xl)",
  variants: {
    fullscreen: {
      true: "h-full rounded-none shadow-none @max-page-narrow/player:rounded-none",
      false: "",
    },
  },
  defaultVariants: { fullscreen: false },
});

/**
 * Where the video plays, at 16:9 and never under 200px tall (YouTube's least player size). The
 * service's element fills it (YouTube puts its frame in the place of the element it was given);
 * nothing but the file's play cover is drawn over it.
 */
export const siteVideoPlayerStageStyle = defineSlotStyle({
  slot: "site-video-player-stage",
  base:
    "relative aspect-video min-h-50 w-full min-w-0 overflow-hidden bg-(--site-player-stage) [&>div]:absolute [&>div]:inset-0 [&>video]:absolute [&>video]:inset-0 [&>video]:size-full [&>video]:object-contain [&>iframe]:absolute [&>iframe]:inset-0 [&_iframe]:size-full [&_iframe]:border-0",
  variants: {
    fullscreen: {
      true: "aspect-auto min-h-0 flex-1",
      false: "",
    },
  },
  defaultVariants: { fullscreen: false },
});

/** The play cover of a paused file: a veil over the whole video with a disc in its middle. */
export const siteVideoPlayerCoverStyle = defineSlotStyle({
  slot: "site-video-player-cover",
  base:
    "absolute inset-0 flex size-full cursor-pointer items-center justify-center border-0 bg-(--site-player-veil) p-0 outline-none focus-visible:shadow-[var(--site-player-focus-ring-inset)]",
  variants: {},
  defaultVariants: {},
});

/** The cover's disc and its play mark. */
export const siteVideoPlayerCoverDiscStyle = defineSlotStyle({
  slot: "site-video-player-cover-disc",
  base:
    "flex size-21 items-center justify-center rounded-(--site-radius-full) bg-(--site-player-cover) text-(--site-player-on-main) shadow-[var(--site-player-cover-shadow)] @max-page-narrow/player:size-16 [&_svg]:size-[46%]",
  variants: {},
  defaultVariants: {},
});

/** The dock under the video: the gauge row over the button row. */
export const siteVideoPlayerDockStyle = defineSlotStyle({
  slot: "site-video-player-dock",
  base: "flex flex-col gap-1.5 px-6 pt-2.5 pb-4 @max-page-narrow/player:px-3.5 @max-page-narrow/player:pt-2 @max-page-narrow/player:pb-3",
  variants: {},
  defaultVariants: {},
});

/** The gauge and the number at its end. */
export const siteVideoPlayerGaugeRowStyle = defineSlotStyle({
  slot: "site-video-player-gauge-row",
  base: "flex min-w-0 items-center gap-3.5 @max-page-narrow/player:gap-2.5",
  variants: {},
  defaultVariants: {},
});

/** The gauge with the tip over it, between the start of the row and the number at its end. */
export const siteVideoPlayerScrubStyle = defineSlotStyle({
  slot: "site-video-player-scrub",
  base: "relative block min-w-0 flex-1",
  variants: {},
  defaultVariants: {},
});

/**
 * The one gauge: the line that takes a press, a drag and the keyboard, drawn at the mock-up's height
 * with an invisible zone 44px tall around it that takes presses too. While the length is not known
 * it moves nothing by a press.
 */
export const siteVideoPlayerGaugeStyle = defineSlotStyle({
  slot: "site-video-player-gauge",
  base:
    "relative block h-7.5 w-full min-w-0 cursor-pointer touch-none rounded-(--site-radius-sm) outline-none select-none before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[''] focus-visible:shadow-[var(--site-player-focus-ring)] @max-page-narrow/player:h-8",
  variants: {
    known: {
      true: "",
      false: "cursor-default",
    },
  },
  defaultVariants: { known: true },
});

/** The gauge's track, the part not yet watched. */
export const siteVideoPlayerTrackStyle = defineSlotStyle({
  slot: "site-video-player-track",
  base: "absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-(--site-radius-full) bg-(--site-player-track) @max-page-narrow/player:h-1.25",
  variants: {},
  defaultVariants: {},
});

/** The part watched, the part a viewer may move within; its width is the share. */
export const siteVideoPlayerSeenStyle = defineSlotStyle({
  slot: "site-video-player-seen",
  base: "absolute inset-y-0 left-0 rounded-(--site-radius-full) bg-(--site-player-seen)",
  variants: {},
  defaultVariants: {},
});

/** The part up to the position; its width is the position's share. */
export const siteVideoPlayerPlayedStyle = defineSlotStyle({
  slot: "site-video-player-played",
  base: "absolute inset-y-0 left-0 rounded-(--site-radius-full) bg-(--site-player-played)",
  variants: {},
  defaultVariants: {},
});

/** The knob on the position, ringed so it reads on the light part of the track too. */
export const siteVideoPlayerKnobStyle = defineSlotStyle({
  slot: "site-video-player-knob",
  base:
    "absolute top-1/2 size-4 -translate-1/2 rounded-(--site-radius-full) bg-(--site-player-knob) shadow-[var(--site-player-knob-shadow)] @max-page-narrow/player:size-3.75",
  variants: {},
  defaultVariants: {},
});

/**
 * What a move past the watched part is told: a tip over the gauge at the watched edge, held inside
 * the gauge's ends. It is a live region, there and empty while it says nothing.
 */
export const siteVideoPlayerTipStyle = defineSlotStyle({
  slot: "site-video-player-tip",
  base:
    "pointer-events-none absolute bottom-full left-[clamp(12%,var(--video-player-tip-at),88%)] z-1 -translate-x-1/2 rounded-(--site-radius-sm) bg-(--site-player-tip) px-3 py-1.5 text-(length:--site-player-fs-tip) leading-(--site-lh-caption) font-(--site-fw-caption) whitespace-nowrap text-(--site-player-on-tip) shadow-[var(--site-player-tip-shadow)] transition-opacity duration-(--site-duration-fast) ease-(--site-ease) @max-page-narrow/player:left-[clamp(26%,var(--video-player-tip-at),74%)] @max-page-narrow/player:text-(length:--site-player-fs-tip-narrow)",
  variants: {
    shown: {
      true: "opacity-100",
      false: "opacity-0",
    },
  },
  defaultVariants: { shown: false },
});

/** The watched share at the gauge's end, the number alone (`31%`). */
export const siteVideoPlayerPercentStyle = defineSlotStyle({
  slot: "site-video-player-percent",
  base:
    "min-w-11 shrink-0 text-right text-(length:--site-player-fs-time) font-(--site-fw-bold) tabular-nums @max-page-narrow/player:min-w-9.5 @max-page-narrow/player:text-(length:--site-player-fs-time-narrow)",
  variants: {},
  defaultVariants: {},
});

/** The button row: the clock at the start, the play group in the middle, sound and full screen at the end. */
export const siteVideoPlayerControlsStyle = defineSlotStyle({
  slot: "site-video-player-controls",
  base: "grid min-w-0 grid-cols-[1fr_auto_1fr] items-center",
  variants: {},
  defaultVariants: {},
});

/** The position and the length (`0:38 / 2:00`). */
export const siteVideoPlayerTimeStyle = defineSlotStyle({
  slot: "site-video-player-time",
  base:
    "min-w-0 text-(length:--site-player-fs-time) font-(--site-fw-caption) whitespace-nowrap tabular-nums @max-page-narrow/player:text-(length:--site-player-fs-time-narrow)",
  variants: {},
  defaultVariants: {},
});

/** The length after the position, dimmer. */
export const siteVideoPlayerTotalStyle = defineSlotStyle({
  slot: "site-video-player-total",
  base: "text-(--site-player-ink-muted)",
  variants: {},
  defaultVariants: {},
});

/** A group of the button row: `play` in the middle, `end` at the end. */
export const siteVideoPlayerGroupStyle = defineSlotStyle({
  slot: "site-video-player-group",
  base: "flex items-center",
  variants: {
    place: {
      play: "justify-center gap-2.5 @max-page-narrow/player:gap-1.5",
      end: "justify-end gap-1 @max-page-narrow/player:gap-0",
    },
  },
  defaultVariants: { place: "play" },
});

/**
 * A round button of the dock: `step` holds a 10-second mark, `icon` a smaller mark; a button that
 * cannot move (forward at the watched edge) turns grey.
 */
export const siteVideoPlayerButtonStyle = defineSlotStyle({
  slot: "site-video-player-button",
  base:
    "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-(--site-radius-full) border-0 bg-transparent p-0 text-(--site-player-ink) outline-none transition-colors duration-(--site-duration-fast) ease-(--site-ease) hover:enabled:bg-(--site-player-hover) focus-visible:shadow-[var(--site-player-focus-ring)] disabled:cursor-default disabled:text-(--site-player-ink-disabled)",
  variants: {
    mark: {
      step: "[&_svg]:size-7.5",
      icon: "[&_svg]:size-5.75",
    },
  },
  defaultVariants: { mark: "icon" },
});

/** The play and pause button, a light disc between the 10-second buttons. */
export const siteVideoPlayerMainStyle = defineSlotStyle({
  slot: "site-video-player-main",
  base:
    "flex size-13 shrink-0 cursor-pointer items-center justify-center rounded-(--site-radius-full) border-0 bg-(--site-player-main) p-0 text-(--site-player-on-main) outline-none focus-visible:shadow-[var(--site-player-focus-ring)] @max-page-narrow/player:size-13.5 [&_svg]:size-1/2",
  variants: {},
  defaultVariants: {},
});

/** A mark the player draws on a button. */
export const siteVideoPlayerGlyphStyle = defineSlotStyle({
  slot: "site-video-player-glyph",
  base: "block shrink-0",
  variants: {},
  defaultVariants: {},
});
