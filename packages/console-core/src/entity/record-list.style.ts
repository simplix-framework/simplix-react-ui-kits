import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * Everything a record list draws: its toolbar, its table and its pager. A list standing on a page
 * is one card holding all three with no gaps between them; one nested in a record's tab takes the
 * frame of the form its tab chose.
 *
 * <p>On a phone (767px and narrower) every control of the toolbar and the pager is 40px tall for a
 * thumb: the chips, the sort, the filter and column buttons, an active filter's chip and its
 * remove button, the search field, the page size and the page buttons. They are the framework's parts,
 * sized by their own utilities, so the rules carry the important flag.
 */
export const recordListStyle = defineSlotStyle({
  slot: "console-record-list",
  base: "max-md:[&_[data-slot=crud-chip-filter-chip]]:!h-10 max-md:[&_[data-part=console-record-list-sort]]:!h-10 max-md:[&_[data-slot=crud-filter-bar-segment]]:!h-auto max-md:[&_[data-slot=crud-filter-bar-trigger]]:!h-10 max-md:[&_[data-slot=crud-filter-bar-clear-button]]:!size-10 max-md:[&_[data-slot=crud-filter-bar-columns-button]]:!size-10 max-md:[&_[data-slot=crud-filter-bar-view-button]]:!size-10 max-md:[&_[data-filter-chip]]:!h-10 max-md:[&_[data-filter-more]]:!h-10 max-md:[&_[data-slot=crud-filter-bar-chip-remove]]:-my-px max-md:[&_[data-slot=crud-filter-bar-chip-remove]]:-mr-1 max-md:[&_[data-slot=crud-filter-bar-chip-remove]]:!h-10 max-md:[&_[data-slot=crud-filter-bar-chip-remove]]:!w-9 max-md:[&_input[type=search]]:!h-10 max-md:[&_[data-part=crud-list-page-size]]:!h-10 max-md:[&_[data-slot=crud-list-page-button]]:!h-10 max-md:[&_[data-slot=crud-list-page-button][data-numbered=false]]:!w-10 max-md:[&_[data-slot=crud-list-page-button][data-numbered=true]]:!min-w-10",
  variants: {
    nested: { true: "", false: "shrink-0 overflow-clip rounded-lg border bg-card [&>[data-testid=crud-list]]:gap-0" },
  },
  defaultVariants: { nested: false },
});

/** The list's search box where a page's own hint stands in it: its text is inset past the magnifier. */
export const recordListHintedSearchStyle = defineSlotStyle({
  slot: "console-record-list-hinted-search",
  as: "part",
  base: "[&_input]:ps-8",
  variants: {},
  defaultVariants: {},
});

/** The toolbar of a list with no filters: the count, the chips and the search, at the table's inset. */
export const recordListToolbarStyle = defineSlotStyle({
  slot: "console-record-list-toolbar",
  as: "part",
  base: "px-3 py-2.5",
  variants: {},
  defaultVariants: {},
});

/**
 * The sort menu's button a list drawn as cards puts in its toolbar, where no header row is left to
 * press: as tall as the toolbar's filter and view controls, outlined, its label in the control type.
 */
export const recordListSortStyle = defineSlotStyle({
  slot: "console-record-list-sort",
  as: "part",
  base: "h-8 gap-1 [&_svg]:size-3.5",
  variants: {},
  defaultVariants: {},
});

/** A column's text drawn emphasised, as the row's name is read (a card's label): heavier, in figures that line up. */
export const recordCellEmphasisStyle = defineSlotStyle({
  slot: "console-record-cell-emphasis",
  base: "font-semibold tabular-nums text-foreground",
  variants: {},
  defaultVariants: {},
});

/**
 * The dot a toned chip draws before its label (`ConsoleProduct.chips`): a 6px circle in the tone the
 * value's badge takes, ringed in the chip's ink while the chip is lit, so it reads on either ground.
 */
export const recordChipDotStyle = defineSlotStyle({
  slot: "console-record-chip-dot",
  base: "inline-block size-1.5 shrink-0 rounded-full [[aria-pressed=true]>&]:ring-1 [[aria-pressed=true]>&]:ring-primary-foreground",
  variants: {
    tone: {
      success: "bg-emerald-500",
      warning: "bg-amber-500",
      pending: "bg-orange-500",
      danger: "bg-red-500",
      info: "bg-blue-500",
      processing: "bg-blue-500",
    },
  },
  defaultVariants: { tone: "info" },
});
