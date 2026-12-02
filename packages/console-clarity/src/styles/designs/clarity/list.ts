/** Clarity overrides for record lists and the avatars the kit draws in them. */
export const listSlots: Record<string, string> = {
    // A list on a page: the card on the surface radius and hairline.
    "console-record-list nested=false": "rounded-[var(--radius-surface)] border-[var(--border)]",
    // A person as letters on a ground tinted by their hue.
    "console-initials-avatar": "font-(--fw-heavy)",
    // A boolean drawn as a mark: an 18px circle, the glyph 12px, on the soft ground of the badge's tone
    // in its ink (true a soft green with a dark green check, false a soft grey with a grey cross).
    "console-record-mark": "size-4.5 [&_svg]:size-3",
    "console-record-mark tone=success": "bg-[var(--success-soft)] text-[var(--success-text)]",
    "console-record-mark tone=neutral": "bg-[var(--surface-3)] text-muted-foreground",
    "console-record-mark tone=warning": "bg-[var(--warn-soft)] text-[var(--warning-text)]",
    "console-record-mark tone=pending": "bg-[var(--warn-soft)] text-[var(--warning-text)]",
    "console-record-mark tone=danger": "bg-[var(--danger-soft)] text-[var(--destructive-text)]",
    "console-record-mark tone=info": "bg-[var(--info-soft)] text-[var(--info-text)]",
    "console-record-mark tone=processing": "bg-[var(--info-soft)] text-[var(--info-text)]",
    // The glyph before a text value: 14px in the muted ink.
    "console-record-value-icon": "text-muted-foreground [&_svg]:size-3.5",
    // An emphasised cell (a card's printed label): strong, figures that line up, 1.5px over the 13px
    // body, a little open, in the foreground ink.
    "console-record-cell-emphasis":
      "font-(--fw-semibold) tabular-nums text-[length:calc(var(--fs-body-sm)+1.5px)] tracking-wide text-foreground",
    // A reference with its open button: the name in the foreground ink, then a 20px ghost square
    // with a 14px glyph in the muted ink that darkens on hover.
    "console-record-reference":
      "gap-1 text-foreground [&>button]:!my-0 [&>button]:size-5 [&>button_svg]:!size-3.5 [&>button]:text-muted-foreground [&>button:hover]:text-foreground",
};
