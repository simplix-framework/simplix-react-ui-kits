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
 * nothing but the file's play cover and its mark of waiting is drawn over it. The video and the cover both fill the stage,
 * so their order in it decides which is on top: a source puts its element first, and
 * the cover, drawn after it, takes the press. The stage is a layer of its own, so what says that a
 * service's player is on its way stands under the service's frame.
 */
export const siteVideoPlayerStageStyle = defineSlotStyle({
  slot: "site-video-player-stage",
  base:
    "relative isolate aspect-video min-h-50 w-full min-w-0 overflow-hidden bg-(--site-player-stage) [&>div]:absolute [&>div]:inset-0 [&>video]:absolute [&>video]:inset-0 [&>video]:size-full [&>video]:object-contain [&>iframe]:absolute [&>iframe]:inset-0 [&_iframe]:size-full [&_iframe]:border-0",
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

/**
 * The mark of a playing file that waits for its data: a ring in a dark disc, in the place of the play
 * cover, so it reads over a light picture and over the black of a file that has not opened. A press
 * goes through it.
 */
export const siteVideoPlayerWaitStyle = defineSlotStyle({
  slot: "site-video-player-wait",
  base: "pointer-events-none absolute inset-0 flex size-full items-center justify-center",
  variants: {},
  defaultVariants: {},
});

/** The disc under the ring. */
export const siteVideoPlayerWaitDiscStyle = defineSlotStyle({
  slot: "site-video-player-wait-disc",
  base: "flex size-16 items-center justify-center rounded-(--site-radius-full) bg-(--site-player-stage)/60",
  variants: {},
  defaultVariants: {},
});

/** The ring that turns, and stands still for a reader who asked for less motion. */
export const siteVideoPlayerWaitRingStyle = defineSlotStyle({
  slot: "site-video-player-wait-ring",
  base:
    "size-9 animate-spin rounded-(--site-radius-full) border-3 border-(--site-player-track) border-t-(--site-player-ink) motion-reduce:animate-none",
  variants: {},
  defaultVariants: {},
});

/**
 * The place of a service's player that is still on its way: a turning ring and `labels.waiting` on the
 * black of the stage, under the service's frame, which covers them as soon as it paints.
 */
export const siteVideoPlayerOpeningStyle = defineSlotStyle({
  slot: "site-video-player-opening",
  base:
    "pointer-events-none absolute inset-0 -z-1 flex size-full flex-col items-center justify-center gap-3 p-4 text-center text-(length:--site-fs-caption) leading-(--site-lh-caption) text-(--site-player-ink)",
  variants: {},
  defaultVariants: {},
});

/** The words of the wait, for a screen reader alone. */
export const siteVideoPlayerWaitTextStyle = defineSlotStyle({
  slot: "site-video-player-wait-text",
  base: "sr-only",
  variants: {},
  defaultVariants: {},
});

/**
 * The dock under the video, one row (the mock-up's 52px): play, 10 seconds back and forward, the gauge
 * between the position and the length with the share at its end taking the free width, then sound and
 * full screen. Below
 * the narrow page tier it wraps into two tight rows (82px): the gauge row first, directly under the
 * video, then the buttons. Its side padding is the frame's corner radius (16px, 12px when narrow), so
 * no visible shape reaches the rounded corners. When narrow it is the radius itself and not a share of the
 * type size: at 200% the padding took the width the five buttons need.
 */
export const siteVideoPlayerDockStyle = defineSlotStyle({
  slot: "site-video-player-dock",
  base: "flex min-w-0 items-center gap-2 px-4 py-1 @max-page-narrow/player:flex-wrap @max-page-narrow/player:gap-x-0 @max-page-narrow/player:gap-y-0 @max-page-narrow/player:px-(--site-radius-xl) @max-page-narrow/player:pt-2.5 @max-page-narrow/player:pb-1",
  variants: {},
  defaultVariants: {},
});

/** The gauge between the position and the length, and the share at its end; below the narrow tier, the whole first row. */
export const siteVideoPlayerGaugeRowStyle = defineSlotStyle({
  slot: "site-video-player-gauge-row",
  base:
    "flex min-w-0 flex-1 items-center gap-3 px-1 @max-page-narrow/player:order-first @max-page-narrow/player:basis-full @max-page-narrow/player:gap-2.5 @max-page-narrow/player:px-1.5",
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
 * The one gauge: the line that takes a press, a drag and the keyboard, 44px tall itself so its own
 * box is the touch zone, with negative margins that keep its row at 24px: inside the one row it spans
 * the row's height, and below the narrow tier its box reaches 10px above and below the thin gauge row
 * (the dock's top padding above, the button row below, whose buttons stay on top of it). While the
 * length is not known it moves nothing by a press.
 */
export const siteVideoPlayerGaugeStyle = defineSlotStyle({
  slot: "site-video-player-gauge",
  base:
    "relative -my-2.5 block h-11 w-full min-w-0 cursor-pointer touch-none rounded-(--site-radius-sm) outline-none select-none focus-visible:shadow-[var(--site-player-focus-ring)]",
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
  base: "absolute inset-y-0 left-0 rounded-(--site-radius-full) bg-(--site-player-seen) forced-colors:bg-[GrayText]",
  variants: {},
  defaultVariants: {},
});

/** The part up to the position; its width is the position's share. */
export const siteVideoPlayerPlayedStyle = defineSlotStyle({
  slot: "site-video-player-played",
  base: "absolute inset-y-0 left-0 rounded-(--site-radius-full) bg-(--site-player-played) forced-colors:bg-[Highlight]",
  variants: {},
  defaultVariants: {},
});

/** The knob on the position, ringed so it reads on the light part of the track too. */
export const siteVideoPlayerKnobStyle = defineSlotStyle({
  slot: "site-video-player-knob",
  base:
    "absolute top-1/2 size-4 -translate-1/2 rounded-(--site-radius-full) bg-(--site-player-knob) forced-colors:bg-[ButtonText] shadow-[var(--site-player-knob-shadow)] @max-page-narrow/player:size-3.75",
  variants: {},
  defaultVariants: {},
});

/**
 * What a move past the watched part is told: a tip over the gauge at the watched edge. It is moved back
 * by the same share of its own width, so it starts with the gauge at 0%, ends with it at 100% and
 * never reaches past either end, however long its words are; words longer than the gauge take a second
 * line. It is a live region, there and empty while it says nothing.
 */
export const siteVideoPlayerTipStyle = defineSlotStyle({
  slot: "site-video-player-tip",
  base:
    "pointer-events-none absolute bottom-full left-(--video-player-tip-at) z-1 w-max max-w-full -translate-x-(--video-player-tip-at) rounded-(--site-radius-sm) bg-(--site-player-tip) px-3 py-1.5 text-(length:--site-player-fs-tip) leading-(--site-lh-caption) font-(--site-fw-caption) text-(--site-player-on-tip) shadow-[var(--site-player-tip-shadow)] transition-opacity duration-(--site-duration-fast) ease-(--site-ease) @max-page-narrow/player:text-(length:--site-player-fs-tip-narrow)",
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

/**
 * The position before the gauge (`0:38`). It never shrinks and is never cut: the gauge between the two
 * times takes what they leave, so a video of over an hour shows both on a 320px phone too.
 */
export const siteVideoPlayerTimeStyle = defineSlotStyle({
  slot: "site-video-player-time",
  base:
    "shrink-0 whitespace-nowrap text-(length:--site-player-fs-time) font-(--site-fw-caption) tabular-nums @max-page-narrow/player:text-(length:--site-player-fs-time-narrow)",
  variants: {},
  defaultVariants: {},
});

/** The length after the gauge (`2:00`), dimmer than the position. */
export const siteVideoPlayerTotalStyle = defineSlotStyle({
  slot: "site-video-player-total",
  base:
    "shrink-0 whitespace-nowrap text-(length:--site-player-fs-time) font-(--site-fw-caption) tabular-nums text-(--site-player-ink-muted) @max-page-narrow/player:text-(length:--site-player-fs-time-narrow)",
  variants: {},
  defaultVariants: {},
});

/**
 * A group of the dock's buttons: `lead` holds play and the 10-second buttons at the start, `end`
 * sound and full screen. Below the narrow tier `lead` takes the free width of the button row, growing from
 * its own width: with a basis of zero it stood on the gauge's row, and its buttons ran into the other group's.
 */
export const siteVideoPlayerGroupStyle = defineSlotStyle({
  slot: "site-video-player-group",
  base: "flex shrink-0 items-center",
  variants: {
    place: {
      lead: "min-w-0 gap-1 @max-page-narrow/player:grow @max-page-narrow/player:gap-0.5",
      end: "justify-end gap-1 @max-page-narrow/player:gap-0",
    },
  },
  defaultVariants: { place: "lead" },
});

/**
 * The side of a dock button. It grows with the reader's type size (2.75rem) as far as the five buttons
 * of the narrow button row fit beside each other in the player's own width, and is never under the 44px
 * a finger needs: at 320px with larger type the buttons ran into each other. The marks and the disc are
 * shares of the button, so they stay inside it at every size.
 *
 * A round button of the dock: `step` holds a 10-second mark, `icon` a smaller mark; a button that
 * cannot move (forward at the watched edge) turns grey. It stands over the gauge's touch box where the
 * two meet below the narrow tier.
 */
export const siteVideoPlayerButtonStyle = defineSlotStyle({
  slot: "site-video-player-button",
  base:
    "relative z-1 flex size-[clamp(44px,calc((100cqw-3rem)/5),2.75rem)] shrink-0 cursor-pointer items-center justify-center rounded-(--site-radius-full) border-0 bg-transparent p-0 text-(--site-player-ink) outline-none transition-colors duration-(--site-duration-fast) ease-(--site-ease) hover:enabled:bg-(--site-player-hover) focus-visible:shadow-[var(--site-player-focus-ring)] disabled:cursor-default disabled:text-(--site-player-ink-disabled)",
  variants: {
    mark: {
      step: "[&_svg]:size-7/11",
      icon: "[&_svg]:size-1/2",
    },
  },
  defaultVariants: { mark: "icon" },
});

/**
 * The play and pause button at the start of the dock: a 44px touch target like the other buttons,
 * drawn as a 36px light disc centred in it, so the disc keeps clear of the dock's edges.
 */
export const siteVideoPlayerMainStyle = defineSlotStyle({
  slot: "site-video-player-main",
  base:
    "relative z-1 flex size-[clamp(44px,calc((100cqw-3rem)/5),2.75rem)] shrink-0 cursor-pointer items-center justify-center rounded-(--site-radius-full) border-0 bg-transparent p-0 text-(--site-player-on-main) outline-none before:absolute before:inset-1/11 before:rounded-(--site-radius-full) before:bg-(--site-player-main) focus-visible:shadow-[var(--site-player-focus-ring)] [&_svg]:relative [&_svg]:size-9/22",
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
