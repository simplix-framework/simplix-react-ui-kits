import { useId, type ReactNode } from "react";
import { slotAttributes } from "@simplix-react/ui/design";

import { settingRowCoversStyle, settingRowFactsStyle, settingRowInputStyle, settingRowNameLineStyle, settingRowNameStyle, settingRowsStyle, settingRowStyle } from "./record-form-setting-row.style";
import type { RecordFormField, RecordMarkTone } from "./record-form-types";

/** Whether a row can bind its visible name to the field's input: number (with or without units), text, email. */
export function settingRowBindsLabel(field: RecordFormField): boolean {
  return field.kind === "number" || field.kind === "text" || field.kind === "email";
}

/** Props for {@link RecordSettingRow}. */
export interface RecordSettingRowProps {
  readonly field: RecordFormField;
  /** Drawn right after the visible name (the field's info button). */
  readonly nameExtra?: ReactNode;
  /** The state the row is marked with (`markChanges`); an unmarked row carries no mark attribute. */
  readonly mark?: RecordMarkTone;
  /** Draws the input, handed the id the visible name points at and the ids of the facts and covers. */
  readonly children: (ids: { readonly controlId: string; readonly describedBy: string | undefined }) => ReactNode;
}

/**
 * One field as a settings row (`RecordFormSection.rows`): the name with its facts at the start,
 * what the field covers in the middle and the input at the end. The name is a label bound to the
 * input where the kind takes an id, else it is hidden from assistive technology and the field's
 * own hidden label names the input. The facts and the covers describe the input.
 */
export function RecordSettingRow({ field, nameExtra, mark, children }: RecordSettingRowProps): ReactNode {
  const id = useId();
  const controlId = `${id}-control`;
  const factsId = `${id}-facts`;
  const coversId = `${id}-covers`;
  const facts = field.row?.facts ?? [];
  const covers = field.row?.covers ?? [];
  const describedBy = [facts.length > 0 ? factsId : undefined, covers.length > 0 ? coversId : undefined].filter(Boolean).join(" ") || undefined;
  const name = settingRowBindsLabel(field) ? <label htmlFor={controlId}>{field.label}</label> : <span aria-hidden="true">{field.label}</span>;
  return (
    <div {...slotAttributes(settingRowStyle, { mark })}>
      <div {...slotAttributes(settingRowNameStyle, {})}>
        {nameExtra ? (
          <div {...slotAttributes(settingRowNameLineStyle, {})}>
            {name}
            {nameExtra}
          </div>
        ) : (
          name
        )}
        {facts.length > 0 ? (
          <dl id={factsId} {...slotAttributes(settingRowFactsStyle, {})}>
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {covers.length > 0 ? (
        <ul id={coversId} {...slotAttributes(settingRowCoversStyle, {})}>
          {covers.map((cover) => (
            <li key={cover}>{cover}</li>
          ))}
        </ul>
      ) : null}
      <div {...slotAttributes(settingRowInputStyle, {})}>{children({ controlId, describedBy })}</div>
    </div>
  );
}

/** The frame of the settings rows of a section: the container their columns answer to. */
export function RecordSettingRows({ children }: { readonly children?: ReactNode }): ReactNode {
  return <div {...slotAttributes(settingRowsStyle, {})}>{children}</div>;
}
