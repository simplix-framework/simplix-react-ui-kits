import { useId, useState, type ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { Grid } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { RecordBadgeView, type RecordBadge } from "./record-value";
import { formFoldBadgesStyle, formFoldBodyStyle, formFoldChevronStyle, formFoldDescriptionStyle, formFoldFieldsStyle, formFoldHeadingStyle, formFoldHeadStyle, formFoldStyle } from "./record-form-fold.style";

/** Props for {@link RecordFoldSection}. */
export interface RecordFoldSectionProps {
  /** The section's key, marked on the card as `data-record-section`. */
  readonly sectionKey: string;
  readonly title?: string;
  readonly description?: string;
  readonly columns?: 1 | 2;
  /** The children are settings rows, drawn edge to edge without the grid. */
  readonly rows?: boolean;
  /** Whether a field inside the section shows an error now. */
  readonly alerted: boolean;
  /**
   * Counts the form's submit attempts. A change while a field inside shows an error opens the
   * section again, so a reader who folded it over its error meets the error at the next attempt.
   */
  readonly attempts: number;
  /** Badges the header shows while the section is folded. */
  readonly badges?: readonly RecordBadge[];
  /** Shows the badges while the section is open too. */
  readonly badgesWhenOpen?: boolean;
  /** Opens or folds the section each time `seq` moves (open-all, close-all); the first `seq` seen is not a command. */
  readonly command?: { readonly open: boolean; readonly seq: number };
  readonly children?: ReactNode;
}

/**
 * A section of a form the reader may fold away (`RecordFormSection.foldable`): a card whose title
 * stands on a header button that says whether the fields are shown and which region it shows.
 * It opens open. Folded, the fields stay mounted with their values but are hidden, so the Tab key
 * passes over them and reaches the next header. It opens again by itself when an error comes to a
 * field inside it, and at each later attempt while the error stands.
 */
export function RecordFoldSection({ sectionKey, title, description, columns = 1, rows, alerted, attempts, badges, badgesWhenOpen, command, children }: RecordFoldSectionProps) {
  const id = useId();
  const headId = `${id}-head`;
  const bodyId = `${id}-body`;
  const [open, setOpen] = useState(true);
  // The attempt an error was last shown at; a new one opens the section, during the render so the
  // focus the form moves to the first refused field finds it shown.
  const signal = alerted ? attempts : -1;
  const [seen, setSeen] = useState(signal);
  if (signal !== seen) {
    setSeen(signal);
    if (alerted && !open) setOpen(true);
  }
  // A command is applied once per `seq`, during the render, as an error's reopening is.
  const [commanded, setCommanded] = useState(command?.seq ?? 0);
  if (command && command.seq !== commanded) {
    setCommanded(command.seq);
    setOpen(command.open);
  }
  return (
    <section data-record-section={sectionKey} {...slotAttributes(formFoldStyle, {})}>
      <h3 {...slotAttributes(formFoldHeadingStyle, {})}>
        <button type="button" id={headId} aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((now) => !now)} {...slotAttributes(formFoldHeadStyle, { open })}>
          <span>{title ?? sectionKey}</span>
          {(badgesWhenOpen || !open) && badges && badges.length > 0 ? <RecordBadgeRow badges={badges} /> : null}
          <ChevronDownIcon aria-hidden {...slotAttributes(formFoldChevronStyle, { open })} />
        </button>
      </h3>
      <div id={bodyId} role="region" aria-labelledby={headId} hidden={!open} {...slotAttributes(formFoldBodyStyle, rows ? { rows: true } : {})}>
        {description ? <p {...slotAttributes(formFoldDescriptionStyle, {})}>{description}</p> : null}
        {/* The columns of a form section: two collapse to one where the card is narrow. */}
        {rows ? (
          children
        ) : (
          <Grid columns={columns} gap="sm" {...partAttributes(formFoldFieldsStyle, {})}>
            {children}
          </Grid>
        )}
      </div>
    </section>
  );
}

/** The badges of a section's header, in one row. */
export function RecordBadgeRow({ badges }: { readonly badges: readonly RecordBadge[] }) {
  return (
    <span {...slotAttributes(formFoldBadgesStyle, {})}>
      {badges.map((badge, index) => (
        // Two badges may read the same, so the place in the row tells them apart.
        <RecordBadgeView key={`${index}:${badge.label}`} badge={badge} />
      ))}
    </span>
  );
}
