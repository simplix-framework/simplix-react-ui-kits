import type { ReactNode } from "react";
import { usePhoneNumber, type PhoneCountryOption, type PhoneNumberState } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { FieldInline, SiteInput } from "./fields";
import { sitePhoneTextStyle } from "./form.style";
import { SiteSelect } from "./select";

/** A country as the calling-code list writes it: the code, then the country's name. */
export function phoneCountryLabel(option: Pick<PhoneCountryOption, "callingCode" | "localName">): string {
  return `+${option.callingCode} ${option.localName}`;
}

/** Props for {@link SitePhoneControl}. */
export interface SitePhoneControlProps {
  /** The number being written: its country, its national text and the ways to change them. */
  readonly state: Pick<PhoneNumberState, "options" | "country" | "national" | "setCountry" | "setNational">;
  /** The accessible name of the calling-code select ("Country calling code"). */
  readonly countryLabel: string;
  /** The accessible name of the number field, where no visible name stands over it. */
  readonly numberLabel?: string;
  readonly placeholder?: string;
  /** The number is refused: the field takes the bad colour and reports `aria-invalid`. */
  readonly invalid?: boolean;
  readonly disabled?: boolean;
}

/**
 * A phone number as two controls on one line: the calling code of a country, and the number in
 * that country's own form. The trigger shows the code alone; the list names each country after
 * its code.
 */
export function SitePhoneControl({ state, countryLabel, numberLabel, placeholder, invalid = false, disabled = false }: SitePhoneControlProps) {
  return (
    <FieldInline>
      <SiteSelect
        label={countryLabel}
        placeholder="+"
        value={state.country ?? null}
        options={state.options.map((option) => ({ value: option.code, label: phoneCountryLabel(option), short: `+${option.callingCode}` }))}
        onValueChange={state.setCountry}
        disabled={disabled}
        fit
      />
      <SiteInput
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        aria-label={numberLabel}
        value={state.national}
        onValueChange={state.setNational}
        placeholder={placeholder}
        invalid={invalid}
        disabled={disabled}
      />
    </FieldInline>
  );
}

/** Props for {@link SitePhoneField}. */
export interface SitePhoneFieldProps extends Omit<SitePhoneControlProps, "state"> {
  /** The number as E.164 (`+821012345678`), or an empty string. */
  readonly value: string;
  /** Called with the E.164 number after every edit, or with `""` once the digits are gone. */
  readonly onValueChange: (value: string) => void;
  /** ISO 3166-1 alpha-2 country the field starts from while the value carries none. */
  readonly defaultCountry?: string;
}

/**
 * A phone number kept as E.164: the framework's phone number state (its countries, its formatting
 * as the reader types) drawn in the site design. It stands in a `FormField as="group"`, which
 * names the two controls together.
 */
export function SitePhoneField({ value, onValueChange, defaultCountry, ...control }: SitePhoneFieldProps) {
  const state = usePhoneNumber({ value, onChange: onValueChange, defaultCountry });
  return <SitePhoneControl state={state} {...control} />;
}

/** A stored number as a reader writes it: the calling code, then the number in the country's own form. */
export function phoneDisplayText(value: string, state: Pick<PhoneNumberState, "selected" | "national">): string {
  return state.selected && state.national !== "" ? `+${state.selected.callingCode} ${state.national}` : value;
}

const NOTHING = () => {};

/** Props for {@link SitePhoneText}. */
export interface SitePhoneTextProps {
  /** The number as E.164 (`+821012345678`). */
  readonly value: string | null | undefined;
  /** What stands in its place while there is none. */
  readonly empty?: ReactNode;
}

/**
 * A stored phone number for reading: the calling code and the number as it is written inside its
 * country (`+82 010-1234-5678`), the two parts the phone field takes, kept on one line. Until the phone library has loaded it shows the value
 * as it is stored.
 */
export function SitePhoneText({ value, empty = null }: SitePhoneTextProps) {
  const state = usePhoneNumber({ value: value ?? "", onChange: NOTHING });
  if (value === null || value === undefined || value === "") return <>{empty}</>;
  return <span {...slotAttributes(sitePhoneTextStyle, {})}>{phoneDisplayText(value, state)}</span>;
}
