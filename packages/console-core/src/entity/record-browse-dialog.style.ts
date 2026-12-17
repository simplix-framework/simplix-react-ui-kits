import { defineSlotStyle } from "@simplix-react/ui/design";

/** The dialog panel: wide enough for the tree beside the rows. */
export const recordBrowseBodyStyle = defineSlotStyle({
  slot: "console-record-browse",
  as: "part",
  base: "",
  variants: {},
  defaultVariants: {},
});

/**
 * The tree and the rows side by side, each scrolling on its own under a fixed height, so a long
 * tree never pushes the rows out of reach. On a phone one of the two fills the dialog.
 */
export const recordBrowsePanesStyle = defineSlotStyle({
  slot: "console-record-browse-panes",
  as: "part",
  base: "grid min-h-0 gap-4",
  variants: {
    phone: { true: "flex-1 grid-cols-1", false: "h-[min(60dvh,560px)] grid-cols-[16rem_minmax(0,1fr)]" },
  },
  defaultVariants: { phone: false },
});

/** The tree: one node per line, the chosen one painted. */
export const recordBrowseTreeStyle = defineSlotStyle({
  slot: "console-record-browse-tree",
  as: "part",
  base: "min-h-0 overflow-y-auto overscroll-contain rounded-md border border-border p-1",
  variants: {
    phone: { true: "border-0 p-0", false: "" },
  },
  defaultVariants: { phone: false },
});

/** One node of the tree: the opening control, then the name that chooses it. */
export const recordBrowseNodeStyle = defineSlotStyle({
  slot: "console-record-browse-node",
  as: "part",
  base: "flex min-h-9 items-center gap-0.5 rounded-sm text-sm [&_[data-toggle]]:inline-flex [&_[data-toggle]]:size-6 [&_[data-toggle]]:shrink-0 [&_[data-toggle]]:items-center [&_[data-toggle]]:justify-center [&_[data-toggle]_svg]:size-4 [&_[data-choose]]:min-h-9 [&_[data-choose]]:flex-1 [&_[data-choose]]:truncate [&_[data-choose]]:rounded-sm [&_[data-choose]]:px-2 [&_[data-choose]]:text-left",
  variants: {
    chosen: {
      true: "[&_[data-choose]]:bg-primary/10 [&_[data-choose]]:font-semibold [&_[data-choose]]:text-foreground",
      false: "[&_[data-choose]:hover]:bg-muted",
    },
  },
  defaultVariants: { chosen: false },
});

/** The rows pane: the heading, the search box, the rows and what the rows lack. */
export const recordBrowseRowsStyle = defineSlotStyle({
  slot: "console-record-browse-rows",
  as: "part",
  base: "flex min-h-0 flex-col gap-2 [&_[data-heading]]:text-sm [&_[data-heading]]:font-semibold [&>ul]:min-h-0 [&>ul]:flex-1 [&>ul]:overflow-y-auto [&>ul]:overscroll-contain [&>[role=radiogroup]]:min-h-0 [&>[role=radiogroup]]:flex-1 [&>[role=radiogroup]]:overflow-y-auto [&>[role=radiogroup]]:overscroll-contain",
  variants: {},
  defaultVariants: {},
});

/** The phone's button to the tree step: what a node is called, then the chosen node. */
export const recordBrowseScopeStepStyle = defineSlotStyle({
  slot: "console-record-browse-scope-step",
  as: "part",
  base: "h-auto min-h-10 w-full justify-start gap-2 [&>span]:text-muted-foreground [&>strong]:flex-1 [&>strong]:truncate [&>strong]:text-left",
  variants: {},
  defaultVariants: {},
});

/** One row: the choice control, the name with its detail, its scopes, its note, why it is unavailable. */
export const recordBrowseRowStyle = defineSlotStyle({
  slot: "console-record-browse-row",
  as: "part",
  base: "border-b border-border last:border-b-0 [&>label]:flex [&>label]:min-h-11 [&>label]:cursor-pointer [&>label]:items-start [&>label]:gap-3 [&>label]:px-2 [&>label]:py-2 [&>label>button]:mt-0.5 [&_[data-text]]:flex [&_[data-text]]:min-w-0 [&_[data-text]]:flex-1 [&_[data-text]]:flex-col [&_[data-text]]:gap-0.5 [&_[data-name]]:flex [&_[data-name]]:flex-wrap [&_[data-name]]:items-baseline [&_[data-name]]:gap-x-1.5 [&_[data-name]>strong]:font-semibold [&_[data-detail]]:text-sm [&_[data-detail]]:text-muted-foreground [&_[data-scopes]]:truncate [&_[data-scopes]]:text-sm [&_[data-scopes]]:text-muted-foreground [&_[data-note]]:text-xs [&_[data-note]]:text-muted-foreground [&_[data-unavailable]]:text-xs [&_[data-unavailable]]:text-muted-foreground",
  variants: {
    picked: { true: "[&>label]:bg-primary/5", false: "[&>label:hover]:bg-muted" },
    disabled: { true: "[&>label]:cursor-not-allowed [&_[data-name]]:opacity-60", false: "" },
  },
  defaultVariants: { picked: false, disabled: false },
});

/** What the rows lack: none read, none matching, and the offer to look in every scope. */
export const recordBrowseEmptyStyle = defineSlotStyle({
  slot: "console-record-browse-empty",
  as: "part",
  base: "flex flex-col items-start gap-2 px-2 py-6 text-sm text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The choice of a multiple pick in the footer: how many, then one chip per value. */
export const recordBrowseChipsStyle = defineSlotStyle({
  slot: "console-record-browse-chips",
  as: "part",
  base: "mr-auto flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-sm [&>span]:text-muted-foreground",
  variants: {},
  defaultVariants: {},
});
