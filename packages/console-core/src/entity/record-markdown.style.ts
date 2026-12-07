import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * A Markdown document read inside a record (`block: "markdown"`): the prose block's frame (the body
 * face at the body size, Korean wrapped between words, a box of about 60% of the window's height
 * that scrolls inside, the focus halo while the keyboard scrolls it), with the document's own
 * blocks laid out in it instead of the stored line breaks. It is drawn on the verbatim block's
 * surface (`console-notice-box-card`), as the prose block is.
 */
export const recordMarkdownBlockStyle = defineSlotStyle({
  slot: "console-record-markdown-block",
  base: "block w-full min-w-0 max-h-[max(60vh,var(--spacing)*60)] overflow-auto overscroll-contain break-keep [overflow-wrap:anywhere] font-sans text-(length:--fs-body) leading-relaxed text-foreground focus-visible:outline-none focus-visible:shadow-[var(--focus-halo)]",
  variants: {},
  defaultVariants: {},
});

/**
 * A heading of the document, on the kit's type scale and below the page's own headings: level 1 at
 * the title step, level 2 at the small title step, level 3 at the body step, level 4 (and the
 * deeper levels drawn as it) at the small body step in the muted ink. A heading opens more space
 * above it than under it, so it reads with the text it heads.
 */
export const recordMarkdownHeadingStyle = defineSlotStyle({
  slot: "console-record-markdown-heading",
  base: "mt-5 mb-2 first:!mt-0 font-(--fw-heavy) text-foreground",
  variants: {
    level: {
      "1": "text-(length:--fs-title) leading-snug",
      "2": "text-(length:--fs-title-sm) leading-snug",
      "3": "text-(length:--fs-body) leading-snug",
      "4": "text-(length:--fs-body-sm) leading-snug text-muted-foreground",
    },
  },
  defaultVariants: { level: "1" },
});

/**
 * A paragraph of the document, apart from the block before it. The first block of a container
 * takes no space above it and the last none under it; these marks are important because a state
 * of a slot is declared below its base.
 */
export const recordMarkdownParagraphStyle = defineSlotStyle({
  slot: "console-record-markdown-paragraph",
  base: "my-2 first:!mt-0 last:!mb-0",
  variants: {},
  defaultVariants: {},
});

/** A bullet or numbered list, indented under the text, its markers in the muted ink; a nested list sits close under its item. */
export const recordMarkdownListStyle = defineSlotStyle({
  slot: "console-record-markdown-list",
  base: "my-2 first:!mt-0 last:!mb-0 ps-5 marker:text-muted-foreground [li>&]:!my-1",
  variants: {
    ordered: { true: "list-decimal", false: "list-disc [li>&]:!list-[circle]" },
  },
  defaultVariants: { ordered: false },
});

/** An item of a list; the paragraphs of a loose item keep the item's own spacing. */
export const recordMarkdownListItemStyle = defineSlotStyle({
  slot: "console-record-markdown-list-item",
  base: "my-1 ps-0.5 [&>p]:!my-1",
  variants: {},
  defaultVariants: {},
});

/** Code inside a sentence (a path, a key): the monospaced face a step smaller, on the muted ground. */
export const recordMarkdownCodeStyle = defineSlotStyle({
  slot: "console-record-markdown-code",
  base: "rounded-sm bg-muted px-1 py-0.5 font-mono text-(length:--fs-body-sm) [overflow-wrap:anywhere]",
  variants: {},
  defaultVariants: {},
});

/** A code block: monospaced, its lines kept, scrolling sideways inside its own box. */
export const recordMarkdownCodeBlockStyle = defineSlotStyle({
  slot: "console-record-markdown-code-block",
  base: "my-3 first:!mt-0 last:!mb-0 overflow-x-auto rounded-md bg-muted p-3 font-mono text-(length:--fs-body-sm) leading-normal whitespace-pre [overflow-wrap:normal] break-normal",
  variants: {},
  defaultVariants: {},
});

/** A block quote: set in from a rule at its start, in the muted ink. */
export const recordMarkdownQuoteStyle = defineSlotStyle({
  slot: "console-record-markdown-quote",
  base: "my-3 first:!mt-0 last:!mb-0 border-s-2 border-border ps-3 text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** A horizontal rule: the hairline between sections. */
export const recordMarkdownRuleStyle = defineSlotStyle({
  slot: "console-record-markdown-rule",
  base: "my-4 border-0 border-t border-border",
  variants: {},
  defaultVariants: {},
});

/** A link that opens outside: the primary ink, underlined so it reads as a link without colour. */
export const recordMarkdownLinkStyle = defineSlotStyle({
  slot: "console-record-markdown-link",
  base: "text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:rounded-sm focus-visible:shadow-[var(--focus-halo)]",
  variants: {},
  defaultVariants: {},
});

/**
 * A table of the document: the framework's table (its header ground, row rules and cell padding)
 * without a card, since the block's own frame bounds it. Its cells keep Korean words whole (`break-keep`) and break a string longer
 * than the column only where it would overflow (`break-word`, which unlike `anywhere` leaves a
 * column's narrowest width at its longest word), so a table wider than the box scrolls sideways
 * inside its own container instead of squeezing its columns to a syllable; cells align to the
 * top, as rows of several lines read.
 */
export const recordMarkdownTableStyle = defineSlotStyle({
  slot: "console-record-markdown-table",
  base: "my-3 first:!mt-0 last:!mb-0 min-w-0 [&_th]:break-keep [&_td]:break-keep [&_th]:[overflow-wrap:break-word] [&_td]:[overflow-wrap:break-word] [&_th]:align-top [&_td]:align-top [&_th]:py-2 [&_th]:h-auto",
  variants: {},
  defaultVariants: {},
});
