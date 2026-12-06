/**
 * Clarity overrides for the kit's screen widgets: the radius and the ground they drew before
 * they were slots, which the clarity class replacements would otherwise redraw.
 */
export const screenSlots: Record<string, string> = {
  "console-attachment-drop": "rounded-md bg-muted/40",
  "console-approval-step": "rounded-md",
  "console-target-label": "text-(length:--fs-control) leading-(--lh-control)",
  "console-target-legend": "text-(length:--fs-control) leading-(--lh-control)",
  "console-target-figures": "text-(length:--fs-badge) leading-(--lh-badge)",
  "console-target-delta": "text-(length:--fs-badge) leading-(--lh-badge)",
  "work-calendar-day-head": "rounded-md",
  "work-calendar-empty": "rounded-md bg-muted/50",
  "work-calendar-legend-bar": "rounded-sm",
  "work-calendar-legend-swatch": "rounded-sm",
};
