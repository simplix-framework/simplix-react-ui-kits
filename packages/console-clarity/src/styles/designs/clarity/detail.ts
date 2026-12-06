/**
 * Clarity overrides for the kit's detail-page parts. Structure, spacing and motion are the classic
 * declarations' (the same in every design); these keys carry clarity's type, colour and radius.
 */
export const detailSlots: Record<string, string> = {
  // The record's head: the name at 18px, the avatar in a soft ring.
  "console-record-head":
    "[&_[data-slot=heading]]:text-[18px] [&_[data-slot=heading]]:leading-[1.3] [&_[data-slot=heading]]:font-(--fw-heavy) [&_[data-slot=heading]]:tracking-[-0.02em] [&>[data-slot=console-initials-avatar]]:shadow-[var(--shadow-avatar-ring)]",
  "console-record-head-subtitle": "text-(length:--fs-control) leading-(--lh-control)",
  // A sub-list in a detail tab, in one of its two forms (language.md, "Lists inside a detail").
  // full: the card on the surface radius and hairline.
  "console-record-sublist kind=full":
    "[&>[data-slot=console-record-list]]:rounded-[var(--radius-surface)] [&>[data-slot=console-record-list]]:border-[var(--border)]",
  // compact: an 11px head and group headings, hairline rules, a 12.5px empty sentence.
  "console-record-sublist kind=compact":
    "[&_[data-slot=table-head]]:text-(length:--fs-label) leading-(--lh-label) [&_[data-slot=table-head]]:border-[var(--border)] [&_[data-slot=table-row]]:border-[var(--border)] [&_[data-part=crud-list-group-cell]]:text-(length:--fs-label) leading-(--lh-label) [&_[data-part=crud-list-group-cell]]:text-[var(--muted-2)] [&_[data-slot=crud-list-empty-text]]:text-(length:--fs-control) leading-(--lh-control)",
  // The note that explains a detail or a form: a card on the second surface, the hairline and the
  // surface radius, its sentence at 12.5px.
  "console-record-note": "text-(length:--fs-control) leading-(--lh-control) text-secondary-foreground",
  "console-record-note framed=true": "rounded-[var(--radius-surface)] border-[var(--border)] bg-[var(--surface-2)]",
  // A section the reader may fold away: a card on the hairline with a 10px radius, its 42px header row
  // on the second surface with the title at 13.5px semibold, ruled off from the fields while they show.
  "console-form-fold": "rounded-xl border-[var(--border)]",
  "console-form-fold-heading": "text-(length:--fs-cell) leading-(--lh-cell) font-(--fw-semibold)",
  "console-form-fold-head": "bg-[var(--surface-2)]",
  "console-form-fold-head open=true": "border-[var(--border)]",
  "console-form-fold-chevron": "text-muted-foreground duration-[var(--dur-base)] ease-[var(--ease)]",
  "console-form-fold-description": "text-(length:--fs-control) leading-(--lh-control) text-muted-foreground",
  "console-form-status": "text-(length:--fs-control) leading-(--lh-control)",
  "console-setting-row": "border-[var(--border)]",
  "console-setting-row-name": "text-(length:--fs-cell) leading-(--lh-cell)",
  "console-setting-row-facts": "text-(length:--fs-badge) leading-(--lh-badge)",
  "console-field-info-body": "text-(length:--fs-control) leading-(--lh-control)",
  "console-field-previous": "text-(length:--fs-control) leading-(--lh-control)",
  "console-setting-row-covers": "text-(length:--fs-control) leading-(--lh-control)",
  // A choice drawn as cards: each card on the hairline with an 8px radius, 10px by 12px in; the chosen
  // one takes a 2px border in the foreground ink. The label is 13px semibold, the description 11.5px muted.
  "console-choice-card": "rounded-[var(--radius-surface)] border-[var(--border)]",
  "console-choice-card chosen=true": "border-foreground",
  "console-choice-card chosen=false": "hover:bg-[var(--hover-bg)]",
  "console-choice-card-label": "text-(length:--fs-body-sm) leading-(--lh-body-sm) font-(--fw-semibold)",
  "console-choice-card-description": "text-(length:--fs-badge) leading-(--lh-badge) text-muted-foreground",
};
