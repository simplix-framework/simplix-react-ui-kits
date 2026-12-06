import { useId, type ReactNode } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { FieldWrapper, NumberInput, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import type { Common, FieldOf } from "./record-form-field-parts";
import { RecordPreviousValue } from "./record-form-changes";
import { numberBounds, refusesRange } from "./record-form-rules";
import type { RecordFieldUnits } from "./record-form-types";
import { unitNumberStyle, unitSelectBoxStyle, unitSelectMeasureStyle, unitSelectStyle } from "./record-form-field-units.style";

/** Characters the framework's number field gives a value with no upper bound (`UI/fields/form/number-field.tsx:43-59`, no step). */
const UNBOUNDED_DIGITS = 8;

/** The framework's digit measure (`UI/fields/form/number-field.tsx:43-59`, no step), the largest over the bounds given. */
export function numberDigits(bounds: readonly { readonly min?: number; readonly max?: number }[]): number {
  const whole = (value: number) => String(Math.floor(Math.abs(value))).length;
  return Math.max(
    ...bounds.map(({ min, max }) => {
      const integers = max === undefined ? UNBOUNDED_DIGITS : Math.max(whole(max), min === undefined ? 1 : whole(min));
      return integers + (min !== undefined && min < 0 ? 1 : 0);
    }),
  );
}

/** Props for {@link UnitNumberField}. */
export interface UnitNumberFieldProps {
  readonly field: FieldOf<"number"> & { readonly units: RecordFieldUnits };
  readonly common: Common;
  readonly value: number | null;
  readonly unit: string;
  readonly onChange: (next: number | null) => void;
  readonly onUnitChange: (next: string) => void;
  /** The id the amount takes in place of the wrapper's, so a visible name elsewhere can point at it. */
  readonly controlId?: string;
  /** The ids of what describes the amount, space separated. */
  readonly describedBy?: string;
  /** The amount and unit the field held when the form opened, drawn first in the group while the field stands changed. */
  readonly previous?: { readonly amount: number | null; readonly unit: string };
}

/**
 * A `number` field with `units`: the amount and a select of its unit as one group under the
 * field's label. The chosen unit gives the amount its bounds, and the box keeps the width the
 * widest unit needs, so it does not change size when the unit does.
 */
export function UnitNumberField({ field, common, value, unit, onChange, onUnitChange, controlId, describedBy, previous }: UnitNumberFieldProps): ReactNode {
  const previousId = useId();
  const described = [describedBy, previous ? previousId : undefined].filter(Boolean).join(" ") || undefined;
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const chosen = { [field.units.key]: unit };
  // A box that refuses a value outside the unit's bounds is given none of them, since the input clamps what it is given.
  const refuse = refusesRange(field, chosen);
  const { min, max } = numberBounds(field, chosen);
  return (
    <FieldWrapper {...common}>
      {({ id }) => (
        <div {...slotAttributes(unitNumberStyle, {})}>
          {previous ? <RecordPreviousValue id={previousId} previous={previous} /> : null}
          <NumberInput
            id={controlId ?? id}
            aria-describedby={described}
            value={value === null ? "" : String(value)}
            onChange={onChange}
            // The number input ignores an empty box (nothing to parse); catch it here so clearing propagates null.
            onChangeCapture={(e) => {
              if ((e.target as HTMLInputElement).value === "") onChange(null);
            }}
            min={refuse ? undefined : min}
            max={refuse ? undefined : max}
            placeholder={field.placeholder}
            disabled={common.disabled}
            required={common.required}
            digits={numberDigits(field.units.options)}
            aria-invalid={!!common.error}
            aria-label={field.labelHidden ? common.label : undefined}
          />
          <span {...slotAttributes(unitSelectBoxStyle, {})}>
            {/* Measures the longest option for the cell the trigger fills; no one reads or reaches it. */}
            <select aria-hidden="true" tabIndex={-1} {...slotAttributes(unitSelectMeasureStyle, {})}>
              {field.units.options.map((option) => (
                <option key={option.value}>{option.label}</option>
              ))}
            </select>
            <Select value={unit} onValueChange={onUnitChange} disabled={common.disabled}>
              <SelectTrigger size="sm" aria-label={t("recordForm.unitOf", { label: common.label })} {...partAttributes(unitSelectStyle, {})}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {field.units.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </span>
        </div>
      )}
    </FieldWrapper>
  );
}
