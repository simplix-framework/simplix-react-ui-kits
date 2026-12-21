import { defineSlotStyle } from "@simplix-react/ui/design";
/**
 * The page header band with the rule under it. The rule casts a short shadow downward, so the
 * figure row folded away underneath reads as sitting behind it.
 */
export const pageHeaderStyle = defineSlotStyle({
  slot: "console-page-header",
  as: "part",
  // The header stands on the canvas with no rule under it; the summary's fold control sits at its
  // right, above the figures.
  base: "mb-1 border-b-0 pb-0 [&_h1+*]:mt-1.5",
  variants: {},
  defaultVariants: {},
});

/** The metadata block under a page header's title. */
export const pageHeaderMetadataStyle = defineSlotStyle({
  slot: "console-page-header-metadata",
  as: "part",
  base: "mt-4",
  variants: {},
  defaultVariants: {},
});

/** The header's own actions, pushed to the row's far end. */
export const pageHeaderActionsStyle = defineSlotStyle({
  slot: "console-page-header-actions",
  base: "ml-auto",
  variants: {},
  defaultVariants: {},
});

/**
 * The sentence under a page header's title that says what the screen is for. On a phone it stands
 * under the row that holds the title and the screen's actions, out of reach of the header's
 * `h1+*` rule, so it keeps 8px from that row itself.
 */
export const pageHeaderDescriptionStyle = defineSlotStyle({
  slot: "console-page-header-description",
  as: "part",
  base: "",
  variants: {
    phone: { true: "mt-2", false: "" },
  },
  defaultVariants: { phone: false },
});

/** The page title on a phone whose bar carries the brand alone: the screen's level-one heading. */
export const pageHeaderPhoneTitleStyle = defineSlotStyle({
  slot: "console-page-header-phone-title",
  as: "part",
  base: "text-xl leading-tight",
  variants: {},
  defaultVariants: {},
});

/**
 * The actions beside the title on a phone: every control 40px tall, a button with a glyph as wide as
 * it is tall, a group of buttons as tall as the rest, the filled action last, at the thumb's end of
 * the row. Whether a glyph button hides its words is the product's to say.
 */
export const pageHeaderPhoneActionsStyle = defineSlotStyle({
  slot: "console-page-header-phone-actions",
  as: "part",
  base: "[&_[data-slot=button]]:!h-10 [&_[data-slot=button]]:!min-h-10 [&_[data-slot=button]]:!min-w-10 [&_[data-slot=button]:has(svg)]:!w-10 [&_[data-slot=button]:has(svg)]:!px-0 [&_[data-slot=button]:has(svg)]:!gap-0 [&_[role=group]]:!h-10 [&_[role=group]_[data-slot=button]]:!h-full [&_[role=group]_[data-slot=button]]:!min-h-0 [&_[data-slot=button]:is([data-variant=primary],[data-variant=default])]:order-last",
  variants: {},
  defaultVariants: {},
});
