import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * One tab of the area switch.
 *
 * <p>Every tab keeps a transparent rule of the ink's height under it, so the current one is no
 * taller than the rest; the ink itself is {@link areaInkStyle}, drawn once for the strip.
 */
export const areaTabStyle = defineSlotStyle({
  slot: "console-area-tab",
  // Under 960px, and again under 800px, the tabs tighten so the whole top level still fits one line beside the tools.
  // The tab runs the bar's whole height against the window's top edge, so its halo is drawn inside it.
  base: "[--focus-halo:var(--focus-halo-inset)] border-b-2 border-transparent px-3 text-sm transition-[color,padding,font-size] duration-[var(--dur-base)] ease-[var(--ease)] max-[960px]:px-1.5 max-[800px]:px-1 rounded-md focus-visible:outline-none focus-visible:shadow-[var(--focus-halo)]",
  variants: {
    current: {
      true: "font-medium",
      false: "text-muted-foreground hover:text-foreground",
    },
  },
  defaultVariants: { current: false },
});

/** The mark before an area tab's label: a 14px glyph set 6px ahead of the words, on their middle. */
export const areaTabIconStyle = defineSlotStyle({
  slot: "console-area-tab-icon",
  base: "inline-flex align-middle me-1.5 -mt-px [&_svg]:size-3.5",
  variants: {},
  defaultVariants: {},
});

/** The strip of area tabs: no gap between tabs, a small one between wrapped lines. */
export const areaSwitchStyle = defineSlotStyle({
  slot: "console-area-switch",
  as: "part",
  base: "gap-y-1 self-stretch",
  variants: {},
  defaultVariants: {},
});

/**
 * The rule under the current area. One element for the strip, placed on the current tab and moved
 * to the next one when the reader picks it, so the mark travels rather than jumping.
 */
export const areaInkStyle = defineSlotStyle({
  slot: "console-area-ink",
  base: "h-0.5 bg-primary forced-colors:bg-[Highlight] [transition:left_var(--dur-slow)_var(--ease),top_var(--dur-slow)_var(--ease),width_var(--dur-slow)_var(--ease)] mt-px",
  variants: {},
  defaultVariants: {},
});
