import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The framework combobox field drawn in the site design: its trigger takes the control line, the
 * value and the chevron of the site select's look, and the line takes the accent while the list is
 * open and the refusal ink while the value is refused.
 */
export const siteComboboxStyle = defineSlotStyle({
  slot: "site-combobox",
  as: "part",
  base:
    "block w-full min-w-0 font-(family-name:--site-font-sans) text-(length:--site-fs-body-pane) leading-(--site-lh-body-pane) text-(--site-ink) [&_fieldset]:m-0 [&_fieldset]:min-w-0 [&_fieldset]:border-0 [&_fieldset]:p-0 [&_[role=combobox]]:h-(--site-control) [&_[role=combobox]]:w-full [&_[role=combobox]]:cursor-pointer [&_[role=combobox]]:text-(length:--site-fs-body-pane) [&_[role=combobox]]:leading-(--site-lh-body-pane) [&_[role=combobox]]:rounded-(--site-radius-md) [&_[role=combobox]]:border [&_[role=combobox]]:border-(--site-control-line) [&_[role=combobox]]:bg-(--site-surface) [&_[role=combobox]]:text-(--site-ink) [&_[role=combobox]]:shadow-none [&_[role=combobox]]:outline-none [&_[role=combobox]]:hover:border-(--site-ink-muted) [&_[role=combobox]]:focus-visible:shadow-[var(--site-focus-ring)] [&_[role=combobox][aria-expanded=true]]:border-(--site-accent) [&_[role=combobox]:disabled]:cursor-not-allowed [&_[role=combobox]:disabled]:opacity-(--site-dim)",
  variants: {
    invalid: {
      true: "[&_[role=combobox]]:border-(--site-bad)",
      false: "",
    },
  },
  defaultVariants: { invalid: false },
});

/**
 * The popover of the list, which the framework opens outside the control: a site floating card that keeps the search
 * box and the foot in view and scrolls the rows between them, in whatever room the window has left. A row takes the
 * measures of a site select's option, and the search box the control's.
 */
export const siteComboboxMenuStyle = defineSlotStyle({
  slot: "site-combobox-menu",
  as: "part",
  base:
    "flex min-w-48 flex-col overflow-hidden rounded-(--site-radius-lg) border border-(--site-line) bg-(--site-surface-raised) p-0 font-(family-name:--site-font-sans) text-(length:--site-fs-body-pane) leading-(--site-lh-body-pane) text-(--site-ink) shadow-[var(--site-shadow-float)] outline-none [&_[data-part=field-combobox-panel]]:min-h-0 [&_[data-part=field-combobox-panel]]:flex-1 [&_[data-part=field-combobox-panel]]:p-1.5 [&_input]:mb-1.5 [&_input]:h-(--site-control) [&_input]:shrink-0 [&_input]:rounded-(--site-radius-md) [&_input]:border [&_input]:border-(--site-control-line) [&_input]:bg-(--site-surface) [&_input]:px-2.5 [&_input]:text-(length:--site-fs-body-pane) [&_input]:leading-(--site-lh-body-pane) [&_input]:text-(--site-ink) [&_input]:shadow-none [&_input]:outline-none [&_input]:placeholder:text-(--site-ink-muted) [&_input::-webkit-search-cancel-button]:grayscale [&_input]:focus-visible:border-(--site-control-line) [&_input]:focus-visible:shadow-[var(--site-focus-ring)] [&_[role=listbox]]:m-0 [&_[role=listbox]]:max-h-80 [&_[role=listbox]]:min-h-0 [&_[role=listbox]]:list-none [&_[role=listbox]]:p-0 [&_[role=option]]:rounded-(--site-radius-md) [&_[role=option]]:px-2.5 [&_[role=option]]:py-1.5 [&_[role=option]]:text-(length:--site-fs-body-pane) [&_[role=option]]:leading-(--site-lh-body-pane) [&_[role=option]]:text-(--site-ink) [&_[role=option]]:hover:bg-transparent [&_[role=option]]:hover:text-(--site-ink) [&_[role=option][data-highlighted]]:bg-(--site-surface-sunken) [&_[role=option][data-highlighted]]:hover:bg-(--site-surface-sunken) [&_[role=option]>svg]:text-(--site-select-check) [&_[role=option]:has([data-slot=site-combobox-lead-end])]:mb-3 [&_[role=option]:has([data-slot=site-combobox-lead-end])]:after:absolute [&_[role=option]:has([data-slot=site-combobox-lead-end])]:after:inset-x-0 [&_[role=option]:has([data-slot=site-combobox-lead-end])]:after:-bottom-1.5 [&_[role=option]:has([data-slot=site-combobox-lead-end])]:after:h-px [&_[role=option]:has([data-slot=site-combobox-lead-end])]:after:bg-(--site-line) [&_[role=option]:has([data-slot=site-combobox-lead-end])]:after:content-['']",
  variants: {},
  defaultVariants: {},
});

/** Marks the last of the options offered first: nothing is drawn, and the row that holds it is set apart from the next. */
export const siteComboboxLeadEndStyle = defineSlotStyle({
  slot: "site-combobox-lead-end",
  base: "hidden",
  variants: {},
  defaultVariants: {},
});
