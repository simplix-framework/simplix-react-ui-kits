import { Fragment } from "react";
import { Button, Text } from "@simplix-react/ui";
import { useTranslation } from "@simplix-react/i18n/react";

import { PARTS_SEPARATOR } from "../layout/join-parts";
import { PACKAGE_NAMESPACE } from "./locales";
import { formErrorCardStyle, formErrorFieldStyle, formErrorFieldsStyle } from "./form-error-summary.style";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

interface FormErrorSummaryProps {
  /** What the server refused, keyed by the field it refused. */
  fieldErrors?: Record<string, string>;
  /** Names a field the way the form's own label names it. */
  label: (field: string) => string;
  /**
   * What the server calls each refused field, keyed by the field —
   * `useCrudFormSubmit`'s `fieldLabels`. Read only where the form has no name of its own.
   */
  serverLabels?: Record<string, string>;
  /** Takes the reader to a field it names; without it the names are text. */
  onSelect?: (field: string) => void;
  /**
   * Whether the form draws the field, so it can be gone to. A field it does not draw is told with
   * the server's message beside its name, since no control below carries that message. Every field
   * is drawn when left out.
   */
  selectable?: (field: string) => boolean;
}

/**
 * Whether a resolver answered with the key it was asked for rather than with a name.
 *
 * @remarks
 * i18next prints the key when the catalogue has no entry, so `t("form.originalApproverName")`
 * returns that whole string and the summary renders it. Two shapes give it away: the text ends in
 * the field name after a dot, which is what a `` t(`form.${field}`) `` resolver produces, or it is
 * a dotted identifier with no space in it, which no label ever is.
 *
 * @param text - What the resolver answered.
 * @param field - The field it was asked about.
 * @returns true when the answer is a lookup key rather than a name.
 */
function isLookupKey(text: string, field: string): boolean {
  if (!text) return true;
  if (text === field || text.endsWith(`.${field}`)) return true;
  return /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/.test(text);
}

/**
 * What a refused form says at the top of itself: how many fields have to change, and which.
 *
 * @remarks
 * A panel is taller than the screen, so the field that caused a refusal is regularly scrolled out
 * of view when the reader presses save. The count on the save button says something was refused
 * but not what, which leaves the reader scrolling the whole panel looking for a red mark. Naming
 * the fields here turns that search into a read, and pressing a name goes to its field.
 *
 * <p><b>A form can only name the fields it draws.</b> When the server refuses one it does not — a
 * field it fills in itself, or one added to the DTO since the screen was built — the form's own
 * resolver has no entry and i18next answers with the lookup key, so the reader is handed
 * `form.originalApproverName` and can do nothing with it. Three names are tried in order: the
 * form's own label, then the server's (`@FieldLabel`, already in the reader's language), then the
 * server's message for that field, which at least says what was wrong with it.
 *
 * <p>Renders nothing until something is refused, so it costs a form nothing to carry.
 */
export function FormErrorSummary({
  fieldErrors,
  label,
  serverLabels,
  onSelect,
  selectable = () => true,
}: FormErrorSummaryProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");

  const fields = Object.keys(fieldErrors ?? {});
  if (fields.length === 0) return null;

  const nameOf = (field: string) => {
    const own = label(field);
    if (!isLookupKey(own, field)) return own;
    return serverLabels?.[field] || fieldErrors?.[field] || field;
  };
  const wordsOf = (field: string) => {
    const name = nameOf(field);
    const message = fieldErrors?.[field];
    return selectable(field) || !message || message === name ? name : `${name}: ${message}`;
  };

  // Two fields can share one name — a server that labels both `originalApproverId` and
  // `originalApproverName` 「원 결재자」 would have the summary say it twice. The count states how
  // many names are listed rather than how many fields were refused, so the figure and the line
  // under it always agree.
  const listed = new Map<string, string>();
  for (const field of fields) {
    const words = wordsOf(field);
    if (!listed.has(words)) listed.set(words, field);
  }

  return (
    <div {...slotAttributes(formErrorCardStyle, {})}>
      <Text as="p" size="sm" weight="medium" tone="destructive">
        {t("formErrors.title", { count: listed.size })}
      </Text>
      <Text as="p" size="caption" {...partAttributes(formErrorFieldsStyle, {})}>
        {[...listed].map(([words, field], index) => (
          <Fragment key={field}>
            {index > 0 ? PARTS_SEPARATOR : null}
            {onSelect && selectable(field) ? (
              <Button type="button" variant="link" size="link" onClick={() => onSelect(field)} {...partAttributes(formErrorFieldStyle, {})}>
                {words}
              </Button>
            ) : (
              words
            )}
          </Fragment>
        ))}
      </Text>
    </div>
  );
}
