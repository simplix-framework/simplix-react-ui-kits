/** Clarity overrides for record lists and the avatars the kit draws in them. */
export const listSlots: Record<string, string> = {
    // A list on a page: the card on the surface radius and hairline.
    "console-record-list nested=false": "rounded-[var(--radius-surface)] border-[var(--border)]",
    // The sort menu's button over cards: the outline button at the 32px of the filter and view
    // segments beside it, its label 12px semibold, the 14px direction arrow after it.
    "console-record-list-sort": "!h-8 gap-1 px-2.5 text-(length:--fs-caption) leading-(--lh-caption) font-(--fw-semibold) [&_svg]:!size-3.5",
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
    // A toned chip's dot: 6px, in the ink the status badge's dot takes for the same tone, ringed in the
    // page ground while its chip is lit (a lit chip is drawn in the foreground ink).
    "console-record-chip-dot": "size-1.5 [[aria-pressed=true]>&]:ring-1 [[aria-pressed=true]>&]:ring-background",
    "console-record-chip-dot tone=success": "bg-[var(--success-text)]",
    "console-record-chip-dot tone=warning": "bg-[var(--warning-text)]",
    "console-record-chip-dot tone=pending": "bg-[var(--warning-text)]",
    "console-record-chip-dot tone=danger": "bg-[var(--destructive-text)]",
    "console-record-chip-dot tone=info": "bg-[var(--info-text)]",
    "console-record-chip-dot tone=processing": "bg-[var(--info-text)]",
    // A badge in a category hue keeps the status badge's geometry, on the hue's soft ground in its ink
    // with no border (blue a soft blue with a dark blue word, violet and green alike).
    "console-record-badge-hue": "[&>[data-slot=status-badge]]:!border-transparent",
    "console-record-badge-hue hue=blue": "[&>[data-slot=status-badge]]:!bg-[var(--hue-blue)] [&>[data-slot=status-badge]]:!text-[var(--hue-blue-ink)]",
    "console-record-badge-hue hue=violet": "[&>[data-slot=status-badge]]:!bg-[var(--hue-violet)] [&>[data-slot=status-badge]]:!text-[var(--hue-violet-ink)]",
    "console-record-badge-hue hue=green": "[&>[data-slot=status-badge]]:!bg-[var(--hue-green)] [&>[data-slot=status-badge]]:!text-[var(--hue-green-ink)]",
    "console-record-badge-hue hue=amber": "[&>[data-slot=status-badge]]:!bg-[var(--hue-amber)] [&>[data-slot=status-badge]]:!text-[var(--hue-amber-ink)]",
    "console-record-badge-hue hue=rose": "[&>[data-slot=status-badge]]:!bg-[var(--hue-rose)] [&>[data-slot=status-badge]]:!text-[var(--hue-rose-ink)]",
    "console-record-badge-hue hue=slate": "[&>[data-slot=status-badge]]:!bg-[var(--hue-slate)] [&>[data-slot=status-badge]]:!text-[var(--hue-slate-ink)]",
    // A text value's icon as a tile in a category hue: a 22px square on the control radius, the hue's
    // soft ground, the 14px glyph in its ink.
    "console-record-icon-tile": "size-5.5 rounded-[var(--radius-control)] [&_svg]:size-3.5",
    "console-record-icon-tile hue=blue": "bg-[var(--hue-blue)] text-[var(--hue-blue-ink)]",
    "console-record-icon-tile hue=violet": "bg-[var(--hue-violet)] text-[var(--hue-violet-ink)]",
    "console-record-icon-tile hue=green": "bg-[var(--hue-green)] text-[var(--hue-green-ink)]",
    "console-record-icon-tile hue=amber": "bg-[var(--hue-amber)] text-[var(--hue-amber-ink)]",
    "console-record-icon-tile hue=rose": "bg-[var(--hue-rose)] text-[var(--hue-rose-ink)]",
    "console-record-icon-tile hue=slate": "bg-[var(--hue-slate)] text-[var(--hue-slate-ink)]",
};
