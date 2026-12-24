import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * A site action: a link or a button drawn as a pressable box. `tone` says how strongly it asks to be
 * pressed (one primary per region), `size` follows the region it stands in (`sm` inside a row, `lg` in a
 * hero), and
 * `block` stretches it over its column, as a plan card's actions are, and lets a long label wrap there.
 * `size` sets the least height, so a wrapped label grows the box instead of overflowing it.
 *
 * <p>The variants are written in declaration order at one specificity. `pad` comes last: a quiet
 * action draws no ground, so it takes narrower side room than the size gives, and how much narrower
 * depends on the size (`quietSm`, `quietMd`); {@link actionPad} picks it from the tone and the size.
 * `subtle` is a quiet action in the muted ink (a way out that should not draw the eye, such as
 * cancelling a subscription); `danger` is outlined in the bad colour for an action that removes.
 *
 * <p>A refused action takes the disabled ground and ink. An action that waits for its answer
 * (`aria-busy`) is refused too, but it keeps its own tone at full strength: a grey button reads as a
 * refusal, and the sentence it draws while it waits (`siteActionWaitTextStyle`) is there to be read.
 */
export const siteActionStyle = defineSlotStyle({
  slot: "site-action",
  base:
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-(--site-radius-md) border border-transparent font-(family-name:--site-font-sans) font-(--site-fw-strong) no-underline outline-none transition-colors duration-(--site-duration-fast) ease-(--site-ease) focus-visible:shadow-[var(--site-focus-ring)] disabled:cursor-not-allowed disabled:not-aria-busy:border-transparent disabled:not-aria-busy:bg-(--site-control-disabled) disabled:not-aria-busy:text-(--site-ink-disabled) aria-disabled:cursor-not-allowed aria-disabled:not-aria-busy:border-transparent aria-disabled:not-aria-busy:bg-(--site-control-disabled) aria-disabled:not-aria-busy:text-(--site-ink-disabled) aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0",
  variants: {
    size: {
      md: "min-h-(--site-control) px-3.5 text-(length:--site-fs-body-pane) leading-(--site-lh-body-pane)",
      sm: "min-h-(--site-control-sm) px-2.5 text-(length:--site-fs-caption) leading-(--site-lh-caption)",
      lg: "min-h-(--site-control-lg) rounded-(--site-radius-lg) px-4.5 text-(length:--site-fs-body-pane) leading-(--site-lh-body-pane)",
    },
    tone: {
      primary: "bg-(--site-accent) text-(--site-on-accent) hover:bg-(--site-accent-strong)",
      secondary: "border-(--site-line) bg-(--site-surface) text-(--site-ink) hover:bg-(--site-surface-sunken)",
      quiet: "bg-transparent text-(--site-accent-text) hover:bg-(--site-accent-soft)",
      subtle: "bg-transparent text-(--site-ink-muted) hover:bg-(--site-accent-soft)",
      danger: "border-(--site-bad) bg-transparent text-(--site-bad) hover:bg-(--site-bad-soft)",
    },
    // A block action fills its column, and a label too long for it wraps inside the box (a sign-in
    // provider with a long name) instead of running past it; the box grows by the lines it needs.
    block: {
      true: "w-full whitespace-normal text-center [overflow-wrap:anywhere]",
      false: "",
    },
    pad: {
      size: "",
      quietSm: "px-1.5",
      quietMd: "px-2",
    },
    // Below the page's narrow tier an action whose place there is elsewhere (a bar's more menu) leaves the row.
    narrow: {
      shown: "",
      hidden: "@max-page-narrow/page:hidden",
    },
  },
  defaultVariants: { tone: "secondary", size: "md", block: false, pad: "size", narrow: "shown" },
});

/**
 * What a waiting action draws: its label, unseen, and the waiting sentence over it in one cell, so the
 * action is as wide as the wider of the two and never narrower than it was before the press.
 */
export const siteActionWaitStyle = defineSlotStyle({
  slot: "site-action-wait",
  base: "grid min-w-0 items-center",
  variants: {},
  defaultVariants: {},
});

/** The label of a waiting action: it holds the action's width and its name, and is not seen. */
export const siteActionWaitLabelStyle = defineSlotStyle({
  slot: "site-action-wait-label",
  base: "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 opacity-0",
  variants: {},
  defaultVariants: {},
});

/** What the action waits for, beside a turning ring; the words alone where less motion is asked for. */
export const siteActionWaitTextStyle = defineSlotStyle({
  slot: "site-action-wait-text",
  base: "col-start-1 row-start-1 inline-flex min-w-0 items-center justify-center gap-2 [&_[data-slot=site-spinner]]:motion-reduce:hidden",
  variants: {},
  defaultVariants: {},
});

/** The side room an action takes: its size's, or a quiet action's narrower room for that size. */
export function actionPad(tone: "primary" | "secondary" | "quiet" | "subtle" | "danger" | undefined, size: "md" | "sm" | "lg" | undefined): "size" | "quietSm" | "quietMd" {
  if (tone !== "quiet" && tone !== "subtle") return "size";
  return size === "sm" ? "quietSm" : "quietMd";
}

/**
 * Why a disabled action cannot run, for a screen reader only, where the page draws no line that says
 * so; the action is described by it. It is taken out of the layout, so it moves nothing beside it.
 */
export const siteActionReasonStyle = defineSlotStyle({
  slot: "site-action-reason",
  base: "sr-only",
  variants: {},
  defaultVariants: {},
});

/**
 * The tooltip that says why a refused action cannot run, opened by a hover, the focus or a press:
 * the raised surface with a line and a soft shadow, fixed beside the action so it moves nothing in
 * the page. Its colours are the `--site-reason-tip-*` tokens, which follow the theme's surface by
 * default.
 */
export const siteReasonTipStyle = defineSlotStyle({
  slot: "site-reason-tip",
  base: "pointer-events-none fixed z-50 flex max-w-[min(22rem,calc(100vw-2rem))] items-start gap-2 rounded-(--site-radius-md) border border-(--site-reason-tip-line) bg-(--site-reason-tip-surface) px-3.5 py-2.5 font-(family-name:--site-font-sans) text-(length:--site-fs-caption) leading-(--site-lh-caption) text-(--site-reason-tip-ink) shadow-(--site-reason-tip-shadow)",
  variants: {
    side: {
      top: "",
      bottom: "",
    },
  },
  defaultVariants: { side: "top" },
});

/** The point of the reason tooltip, turned toward the action. */
export const siteReasonTipArrowStyle = defineSlotStyle({
  slot: "site-reason-tip-arrow",
  base: "absolute size-2.5 rotate-45 bg-(--site-reason-tip-surface)",
  variants: {
    side: {
      top: "-bottom-1.25 border-r border-b border-(--site-reason-tip-line)",
      bottom: "-top-1.25 border-t border-l border-(--site-reason-tip-line)",
    },
  },
  defaultVariants: { side: "top" },
});

/** The mark at the start of the reason. */
export const siteReasonTipIconStyle = defineSlotStyle({
  slot: "site-reason-tip-icon",
  base: "mt-px size-4 shrink-0 text-(--site-reason-tip-icon)",
  variants: {},
  defaultVariants: {},
});
