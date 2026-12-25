import { defineSlotStyle } from "@simplix-react/ui/design";

/** The box a comparison answers the width of: beside each other its rows, one over the other where it is narrow. */
export const recordComparisonStyle = defineSlotStyle({
  slot: "record-comparison",
  base: "@container col-span-full w-full min-w-0 overflow-hidden rounded-lg border border-border",
  variants: {},
  defaultVariants: {},
});

/** The table itself: the names of the rows a quarter of it, the records the same width each. */
export const recordComparisonTableStyle = defineSlotStyle({
  slot: "record-comparison-table",
  base: "w-full table-fixed border-collapse text-sm @max-md:block",
  variants: {},
  defaultVariants: {},
});

/** The rows of the head or of the body. */
export const recordComparisonGroupStyle = defineSlotStyle({
  slot: "record-comparison-group",
  base: "@max-md:block",
  variants: {},
  defaultVariants: {},
});

/** One row. Where the box is narrow its name takes a line of its own over the values. */
export const recordComparisonRowStyle = defineSlotStyle({
  slot: "record-comparison-row",
  base: "border-b border-border last:border-b-0 @max-md:grid @max-md:grid-cols-2",
  variants: { part: { head: "bg-muted/40", body: "" } },
  defaultVariants: { part: "body" },
});

/** The name of a row, and the empty corner over the names. */
export const recordComparisonNameStyle = defineSlotStyle({
  slot: "record-comparison-name",
  base: "w-1/4 px-3 py-2 text-start align-top font-normal text-muted-foreground @max-md:col-span-2 @max-md:w-auto @max-md:pb-0",
  variants: { corner: { true: "@max-md:hidden", false: "" } },
  defaultVariants: { corner: false },
});

/** The name of a record at the head of its column. */
export const recordComparisonHeadStyle = defineSlotStyle({
  slot: "record-comparison-head",
  base: "min-w-0 px-3 py-2 text-start align-top font-semibold wrap-anywhere",
  variants: {},
  defaultVariants: {},
});

/** One value of a record. */
export const recordComparisonValueStyle = defineSlotStyle({
  slot: "record-comparison-value",
  base: "min-w-0 px-3 py-2 align-top wrap-anywhere",
  variants: {},
  defaultVariants: {},
});
