import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The control that chooses among a tab's lists: on a phone it spans the tab and lays its choices in
 * two equal columns, so four lists stand two over two rather than three over one. A name longer than
 * its column breaks between words inside its choice, never inside a word. The sliding thumb is hidden
 * there and the chosen choice is painted itself, since the thumb follows a choice along one row only.
 */
export const recordTabListsChoiceStyle = defineSlotStyle({
  slot: "console-record-tab-lists-choice",
  base: "max-sm:w-full max-sm:[&_[data-slot=segmented-control]]:grid max-sm:[&_[data-slot=segmented-control]]:w-full max-sm:[&_[data-slot=segmented-control]]:grid-cols-2 max-sm:[&_[data-slot=segmented-control-item]]:h-auto max-sm:[&_[data-slot=segmented-control-item]]:min-h-8 max-sm:[&_[data-slot=segmented-control-item]]:py-1 max-sm:[&_[data-slot=segmented-control-item]]:leading-tight max-sm:[&_[data-slot=segmented-control-item]]:whitespace-normal max-sm:[&_[data-slot=segmented-control-item]]:[word-break:keep-all] max-sm:[&_[data-slot=segmented-control-thumb]]:hidden max-sm:[&_[data-slot=segmented-control-item][aria-selected=true]]:bg-background max-sm:[&_[data-slot=segmented-control-item][aria-selected=true]]:shadow-sm",
  variants: {},
  defaultVariants: {},
});
