import { usePhoneNumber, type PhoneCountryOption, type PhoneNumberState } from "@simplix-react/ui";

import { FieldInline, SiteInput } from "./fields";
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
