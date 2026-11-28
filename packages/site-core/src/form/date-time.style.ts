import { defineSlotStyle } from "@simplix-react/ui/design";

/**
 * The framework's date picker in the site design: its trigger on the control line, in the site's
 * control height, radius and sans face; the line takes the accent while the calendar is open.
 */
export const siteDateStyle = defineSlotStyle({
  slot: "site-date",
  base:
    "min-w-0 [&_[data-slot=date-picker-trigger]]:h-(--site-control) [&_[data-slot=date-picker-trigger]]:w-full [&_[data-slot=date-picker-trigger]]:rounded-(--site-radius-md) [&_[data-slot=date-picker-trigger]]:border-(--site-control-line) [&_[data-slot=date-picker-trigger]]:bg-(--site-surface) [&_[data-slot=date-picker-trigger]]:font-(family-name:--site-font-sans) [&_[data-slot=date-picker-trigger]]:text-(length:--site-fs-body-pane) [&_[data-slot=date-picker-trigger]]:text-(--site-ink) [&_[data-slot=date-picker-trigger]]:shadow-none [&_[data-slot=date-picker-trigger]]:hover:border-(--site-ink-muted) [&_[data-slot=date-picker-trigger]]:focus-visible:shadow-[var(--site-focus-ring)] [&_[data-slot=date-picker-trigger][data-state=open]]:border-(--site-accent) [&_[data-slot=date-picker-trigger][data-empty=true]]:text-(--site-ink-muted)",
  variants: {},
  defaultVariants: {},
});

/**
 * The framework's time picker in the site design: its row of boxes on the control line, as wide
 * as the column, in the site's control height and radius; the chosen half of the day on the accent.
 * The lists a wide window opens under the boxes are a raised site surface, the held value on the accent.
 */
export const siteTimeStyle = defineSlotStyle({
  slot: "site-time",
  base:
    "min-w-0 [&>[data-slot=time-select-control]]:w-full [&>[data-slot=time-select-control]]:min-w-max [&_[data-slot=time-select-row]]:h-(--site-control) [&_[data-slot=time-select-row]]:rounded-(--site-radius-md) [&_[data-slot=time-select-row]]:border-(--site-control-line) [&_[data-slot=time-select-row]]:bg-(--site-surface) [&_[data-slot=time-select-row]]:font-(family-name:--site-font-sans) [&_[data-slot=time-select-row]]:text-(--site-ink) [&_[data-slot=time-select-row]]:focus-within:border-(--site-accent) [&_[data-slot=time-spinner-input]]:text-(length:--site-fs-body-pane) [&_[data-slot=time-meridiem]]:border-(--site-control-line) [&_[data-slot=time-meridiem-option]]:text-(length:--site-fs-caption) [&_[data-slot=time-meridiem-option][aria-pressed=true]]:bg-(--site-accent) [&_[data-slot=time-meridiem-option][aria-pressed=true]]:text-(--site-on-accent) [&_[data-slot=time-select-colon]]:border-(--site-control-line) [&_[data-slot=time-select-colon]]:text-(--site-ink-muted) [&_[data-slot=time-spinner-steppers]]:border-(--site-control-line) [&_[data-slot=time-scroll-column]]:rounded-(--site-radius-md) [&_[data-slot=time-scroll-column]]:border-(--site-line) [&_[data-slot=time-scroll-column]]:bg-(--site-surface-raised) [&_[data-slot=time-scroll-column]]:shadow-[var(--site-shadow-float)] [&_[data-slot=time-scroll-option]]:rounded-(--site-radius-sm) [&_[data-slot=time-scroll-option]]:text-(length:--site-fs-body-pane) [&_[data-slot=time-scroll-option]]:text-(--site-ink) [&_[data-slot=time-scroll-option][data-selected=true]]:bg-(--site-accent) [&_[data-slot=time-scroll-option][data-selected=true]]:text-(--site-on-accent)",
  variants: {},
  defaultVariants: {},
});
