import { defineSlotStyle } from "@simplix-react/ui/design";

/** The dashed ground a file is dropped on, tinted while one is dragged over it. */
export const attachmentDropStyle = defineSlotStyle({
  slot: "console-attachment-drop",
  base: "gap-3 rounded-md bg-muted/40 px-4 py-3 outline-1 outline-dashed outline-muted-foreground/40",
  variants: { dragging: { true: "bg-primary/10 outline-primary", false: "" } },
  defaultVariants: { dragging: false },
});

/** One row of a repeated field, ruled off from the row above it rather than boxed. */
export const repeatRowStyle = defineSlotStyle({
  slot: "repeat-row",
  as: "part",
  base: "border-t border-border pt-3 first:border-t-0 first:pt-0",
  variants: {},
  defaultVariants: {},
});

/** The fade at the foot of a scrolling form that says more fields lie below. */
export const formMoreStyle = defineSlotStyle({
  slot: "console-form-more",
  base: "",
  // Painted only while fields lie below: with nothing under it the strip is bare room, so a form
  // on a surface other than a card (a sign-in page) shows no card-coloured block.
  variants: { overflow: { true: "bg-gradient-to-t from-card to-transparent", false: "" } },
  defaultVariants: { overflow: false },
});

/**
 * Holds the footer of the form inside it at the bottom of the window while the form is taller
 * than it, on a flowing page. The scroll margin on the body's content keeps a field the keyboard
 * moves to, at the bottom of the window, out from under the footer. `contents` leaves the panel's height chain as it is.
 */
export const formStickyStyle = defineSlotStyle({
  slot: "console-form-sticky",
  base: "contents [&_[data-crud-slot=body]_*]:scroll-mb-16 [&_[data-crud-slot=footer]]:sticky [&_[data-crud-slot=footer]]:bottom-0 [&_[data-crud-slot=footer]]:z-10 [&_[data-crud-slot=footer]]:bg-background",
  variants: {},
  defaultVariants: {},
});

/** What a section without a title is for, over its fields and across both of its columns. */
export const formSectionDescriptionStyle = defineSlotStyle({
  slot: "console-form-section-description",
  base: "col-span-full text-sm text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/** The line beside Save that says why it is held, or how many values changed. */
export const formStatusStyle = defineSlotStyle({
  slot: "console-form-status",
  base: "text-sm text-muted-foreground",
  // No default: a line drawn without an error carries no `data-alert`.
  variants: { alert: { true: "text-destructive" } },
  defaultVariants: {},
});

/** The button of the status line that counts the errors: the line's alert tone, not the link colour. */
export const formStatusCountStyle = defineSlotStyle({
  slot: "console-form-status-count",
  as: "part",
  base: "text-destructive",
  variants: {},
  defaultVariants: {},
});

/** A one-time code: one card per digit, in a row centred in the form and read as one control. */
export const otpGroupStyle = defineSlotStyle({
  slot: "console-otp",
  base: "flex justify-center gap-2",
  variants: {},
  defaultVariants: {},
});

/** One digit of a one-time code, drawn as a card with the digit centred in a large type size. */
export const otpDigitStyle = defineSlotStyle({
  slot: "console-otp-digit",
  as: "part",
  base: "h-14 w-12 rounded-lg border border-border bg-card p-0 text-center text-2xl font-semibold tabular-nums shadow-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-invalid:border-destructive aria-invalid:ring-destructive/30 disabled:bg-muted disabled:opacity-60",
  variants: {},
  defaultVariants: {},
});

/** Where a file is picked or dropped: a dashed ground holding the picking control and what the field takes, tinted while a file is dragged over it. */
export const fileDropStyle = defineSlotStyle({
  slot: "console-form-file-drop",
  base: "flex min-h-15 min-w-0 items-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2",
  variants: { dragging: { true: "border-upload bg-upload-soft", false: "" } },
  defaultVariants: { dragging: false },
});

/** The control that picks a file, drawn in the upload colour. */
export const filePickStyle = defineSlotStyle({
  slot: "console-form-file-pick",
  as: "part",
  base: "shrink-0 border-upload text-upload hover:bg-upload-soft hover:text-upload",
  variants: {},
  defaultVariants: {},
});

/** The control that sends a failed upload again, drawn in the tone of the failure it answers. */
export const fileRetryStyle = defineSlotStyle({
  slot: "console-form-file-retry",
  as: "part",
  base: "border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive",
  variants: {},
  defaultVariants: {},
});

/** One file of a file field: a boxed line with its mark, its name over its facts, and what can be done to it, as tall as the ground a file is picked on. A failed upload takes the destructive tone. */
export const fileRowStyle = defineSlotStyle({
  slot: "console-form-file-row",
  base: "relative flex min-h-15 min-w-0 items-center gap-3 overflow-hidden rounded-lg border bg-card px-3 py-2",
  variants: {
    state: { stored: "border-border", uploading: "border-border", failed: "border-destructive/50 bg-destructive/5" },
    // A file held over the row is about to take the place of the row's own.
    dragging: { true: "border-dashed border-upload bg-upload-soft", false: "" },
  },
  defaultVariants: { state: "stored", dragging: false },
});

/** The name of a file over the line of its facts; it gives way to the mark and the controls beside it. */
export const fileRowBodyStyle = defineSlotStyle({
  slot: "console-form-file-body",
  base: "flex min-w-0 flex-1 flex-col gap-0.5",
  variants: {},
  defaultVariants: {},
});

/** The name of a file, cut where the line ends. */
export const fileNameStyle = defineSlotStyle({
  slot: "console-form-file-name",
  base: "min-w-0 truncate text-sm font-medium",
  variants: {},
  defaultVariants: {},
});

/** The facts under a file's name: its type, size and state in one small line of even figures. */
export const fileCaptionStyle = defineSlotStyle({
  slot: "console-form-file-caption",
  base: "min-w-0 truncate text-xs tabular-nums",
  variants: { tone: { muted: "text-muted-foreground", upload: "text-upload", failed: "font-medium text-destructive" } },
  defaultVariants: { tone: "muted" },
});

/** The mark of a file that is no picture: a sheet in the hue of its kind, lettered with its ending. */
export const fileTileStyle = defineSlotStyle({
  slot: "console-form-file-tile",
  base: "flex h-10 w-11 shrink-0 items-center justify-center rounded-md text-xs font-bold uppercase [&_svg]:size-4",
  variants: {
    hue: {
      rose: "bg-[var(--hue-rose)] text-[var(--hue-rose-ink)]",
      blue: "bg-[var(--hue-blue)] text-[var(--hue-blue-ink)]",
      green: "bg-[var(--hue-green)] text-[var(--hue-green-ink)]",
      amber: "bg-[var(--hue-amber)] text-[var(--hue-amber-ink)]",
      violet: "bg-[var(--hue-violet)] text-[var(--hue-violet-ink)]",
      slate: "bg-[var(--hue-slate)] text-[var(--hue-slate-ink)]",
    },
  },
  defaultVariants: { hue: "slate" },
});

/** The turning mark of an upload in progress. */
export const fileSpinStyle = defineSlotStyle({
  slot: "console-form-file-spin",
  base: "size-4 shrink-0 animate-spin text-upload",
  variants: {},
  defaultVariants: {},
});

/** The track of an upload bar, along the lower edge of the row: the row is as tall while its file is uploaded as before and after. */
export const fileBarStyle = defineSlotStyle({
  slot: "console-form-file-bar",
  base: "absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-muted",
  variants: {},
  defaultVariants: {},
});

/** What moves along an upload bar: a third of the track that crosses it while the progress is not known. */
export const fileBarFillStyle = defineSlotStyle({
  slot: "console-form-file-bar-fill",
  base: "h-full w-1/3 rounded-full bg-upload animate-upload-sweep",
  variants: {},
  defaultVariants: {},
});

/** The browser's own file input behind the image field's button: present for the picker, never drawn. */
export const imageInputStyle = defineSlotStyle({
  slot: "console-form-image-input",
  base: "hidden",
  variants: {},
  defaultVariants: {},
});

/** A choice drawn as cards takes the whole row of its section, whatever the section's columns. */
export const choiceFieldStyle = defineSlotStyle({
  slot: "console-choice-field",
  as: "part",
  base: "col-span-full",
  variants: {},
  defaultVariants: {},
});

/** A field marked `fullRow` takes the whole row of its grid, its neighbours keeping their columns. */
export const fullRowFieldStyle = defineSlotStyle({
  slot: "console-full-row-field",
  as: "part",
  base: "col-span-full",
  variants: {},
  defaultVariants: {},
});

/** What the cards of a choice measure their columns against: the width the field has. */
export const choiceCardsFrameStyle = defineSlotStyle({
  slot: "console-choice-cards-frame",
  base: "@container",
  variants: {},
  defaultVariants: {},
});

/**
 * The radio group of a choice drawn as cards: one column, two from a small frame, and the widest
 * step taken from how many cards there are so that the last row is never a lone card: four cards
 * go four across from a frame of 56rem (four cards of at least 13rem with their gaps) and two and
 * two below it; one card takes the whole width; two, three, five and more go three across where
 * space allows (`count` is the number of cards, `more` five or more).
 */
export const choiceCardsStyle = defineSlotStyle({
  slot: "console-choice-cards",
  as: "part",
  base: "grid-cols-1 gap-2",
  variants: {
    count: {
      "1": "",
      "2": "@sm:grid-cols-2 @2xl:grid-cols-3",
      "3": "@sm:grid-cols-2 @2xl:grid-cols-3",
      "4": "@sm:grid-cols-2 @4xl:grid-cols-4",
      more: "@sm:grid-cols-2 @2xl:grid-cols-3",
    },
  },
  defaultVariants: { count: "3" },
});

/**
 * One option of a choice drawn as cards: a bordered card holding the option's label over its
 * description. The chosen one takes a 2px border in the foreground ink, its padding a pixel less
 * so the text does not move; the card shows the focus of the radio it holds.
 */
export const choiceCardStyle = defineSlotStyle({
  slot: "console-choice-card",
  base: "relative flex cursor-pointer flex-col gap-0.5 rounded-md border bg-card px-3 py-2.5 has-[:focus-visible]:shadow-[var(--focus-halo)] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
  variants: { chosen: { true: "border-2 border-foreground px-2.75 py-2.25", false: "border-input hover:bg-muted/40" } },
  defaultVariants: { chosen: false },
});

/** The radio a card holds: kept for the keyboard and assistive technology, drawn by the card instead. */
export const choiceCardRadioStyle = defineSlotStyle({
  slot: "console-choice-card-radio",
  as: "part",
  base: "sr-only",
  variants: {},
  defaultVariants: {},
});

/** The label of an option that carries a badge, with the badge beside it. */
export const choiceCardTitleStyle = defineSlotStyle({
  slot: "console-choice-card-title",
  base: "flex flex-wrap items-center gap-1.5",
  variants: {},
  defaultVariants: {},
});

/** The option's label on its card. */
export const choiceCardLabelStyle = defineSlotStyle({
  slot: "console-choice-card-label",
  base: "text-sm font-semibold",
  variants: {},
  defaultVariants: {},
});

/** What choosing the option means, under its label. */
export const choiceCardDescriptionStyle = defineSlotStyle({
  slot: "console-choice-card-description",
  base: "text-xs text-muted-foreground",
  variants: {},
  defaultVariants: {},
});

/**
 * How many required fields are answered, as a badge under the form's title: the muted ground with
 * the answered count in the strong ink while fields are left, which takes the reader to the first
 * of them when pressed, and the success ground with a check once every one is answered.
 */
export const formProgressStyle = defineSlotStyle({
  slot: "console-form-progress",
  base: "mt-1.5 inline-flex h-6 items-center gap-1 self-start whitespace-nowrap rounded-full px-2.5 text-xs font-semibold [&_svg]:size-3.5 [&_strong]:text-foreground",
  variants: {
    done: {
      true: "bg-success-soft text-[var(--success-text)]",
      false: "cursor-pointer bg-secondary text-muted-foreground transition-colors duration-[var(--dur-fast)] hover:bg-[var(--surface-3)] focus-visible:outline-2 focus-visible:outline-ring",
    },
    // Every required field is answered and one is still refused: the summary's red, over the grey.
    alert: { true: "bg-destructive/10 text-destructive hover:bg-destructive/15" },
  },
  defaultVariants: { done: false },
});

/**
 * A tick field: its box right after its label, with no leader line, and its description under the
 * row from the label's edge.
 */
export const tickFieldStyle = defineSlotStyle({
  slot: "console-tick-field",
  base: "[&_[data-slot=field-leader]]:hidden [&_[data-slot=field-trailing-row]]:gap-2.5",
  variants: {},
  defaultVariants: {},
});

/**
 * A field whose choices stand in it as chips. A chip longer than the field goes on over more lines, with its remove
 * control beside them: kept on one line it ran out of the field, and what stands at the end of the name (that it left
 * the list) and the control went with it.
 */
export const chipFieldStyle = defineSlotStyle({
  slot: "console-chip-field",
  base:
    "[&_[data-part=field-multiselect-chip]]:!h-auto [&_[data-part=field-multiselect-chip]]:!min-h-5 [&_[data-part=field-multiselect-chip]]:!max-w-full [&_[data-part=field-multiselect-chip]]:!min-w-0 [&_[data-part=field-multiselect-chip]]:!shrink " +
    "[&_[data-part=field-multiselect-chip]]:!py-px [&_[data-part=field-multiselect-chip]]:!rounded-[calc(var(--spacing)*2.5)] [&_[data-part=field-multiselect-chip]]:text-start [&_[data-part=field-multiselect-chip]]:!whitespace-normal [&_[data-part=field-multiselect-chip]]:wrap-anywhere " +
    "[&_[data-slot=field-multiselect-remove]]:shrink-0",
  variants: {},
  defaultVariants: {},
});
