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
    "block w-full min-w-0 font-(family-name:--site-font-sans) text-(length:--site-fs-body-pane) leading-(--site-lh-body-pane) text-(--site-ink) [&_fieldset]:m-0 [&_fieldset]:min-w-0 [&_fieldset]:border-0 [&_fieldset]:p-0 [&_[role=combobox]]:h-(--site-control) [&_[role=combobox]]:w-full [&_[role=combobox]]:cursor-pointer [&_[role=combobox]]:rounded-(--site-radius-md) [&_[role=combobox]]:border [&_[role=combobox]]:border-(--site-control-line) [&_[role=combobox]]:bg-(--site-surface) [&_[role=combobox]]:text-(--site-ink) [&_[role=combobox]]:shadow-none [&_[role=combobox]]:outline-none [&_[role=combobox]]:hover:border-(--site-ink-muted) [&_[role=combobox]]:focus-visible:shadow-[var(--site-focus-ring)] [&_[role=combobox][aria-expanded=true]]:border-(--site-accent) [&_[role=combobox]:disabled]:cursor-not-allowed [&_[role=combobox]:disabled]:opacity-(--site-dim)",
  variants: {
    invalid: {
      true: "[&_[role=combobox]]:border-(--site-bad)",
      false: "",
    },
  },
  defaultVariants: { invalid: false },
});
