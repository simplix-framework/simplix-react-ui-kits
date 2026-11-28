import type { ReactNode } from "react";
import { countryFromTimezone, useCountryOptions, type CountryOption } from "@simplix-react/ui";

import { SiteAction } from "../action/site-action";

import { FieldInline } from "./fields";
import { SiteSelect, type SiteSelectOption } from "./select";

/** The countries as the options of a select: each by its code, under its name in the reader's language. */
export function countrySelectOptions(countries: readonly Pick<CountryOption, "code" | "localName">[]): SiteSelectOption<string>[] {
  return countries.map((country) => ({ value: country.code, label: country.localName }));
}

/** The country of the time zone the browser reports, or undefined where the zone names none. */
export function countryOfBrowserZone(): string | undefined {
  return countryFromTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
}

/** Props for {@link SiteCountryControl}. */
export interface SiteCountryControlProps {
  /** The countries to choose from. */
  readonly countries: readonly Pick<CountryOption, "code" | "localName">[];
  /** ISO 3166-1 alpha-2 code of the chosen country, or `null`. */
  readonly value: string | null;
  readonly onValueChange: (code: string) => void;
  /** The select's accessible name; the field's visible name stands over it in a `FormField as="group"`. */
  readonly label: string;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  /**
   * Offers the country of the reader's time zone beside the select: the action's accessible name
   * and its glyph, which the product draws. Left out, the field is the select alone.
   */
  readonly detect?: { readonly name: string; readonly glyph: ReactNode };
  /** The country the detect action chooses; `undefined` where it cannot tell, and the action is then left out. */
  readonly detected?: string;
}

/** A country chosen from a list, with the way to take the one the reader's time zone names. */
export function SiteCountryControl({ countries, value, onValueChange, label, placeholder, disabled = false, detect, detected }: SiteCountryControlProps) {
  const select = <SiteSelect label={label} placeholder={placeholder} value={value} options={countrySelectOptions(countries)} onValueChange={onValueChange} disabled={disabled} block />;
  if (detect === undefined || detected === undefined || disabled) return select;
  return (
    <FieldInline>
      {select}
      <SiteAction id="detectCountry" label={detect.glyph} name={detect.name} tone="secondary" onSelect={() => onValueChange(detected)} />
    </FieldInline>
  );
}

/** Props for {@link SiteCountryField}. */
export type SiteCountryFieldProps = Omit<SiteCountryControlProps, "countries" | "detected">;

/**
 * A country kept as its ISO 3166-1 alpha-2 code: the framework's list of countries, named in the
 * reader's language, drawn as a site select.
 */
export function SiteCountryField(props: SiteCountryFieldProps) {
  const countries = useCountryOptions();
  return <SiteCountryControl {...props} countries={countries} detected={props.detect === undefined ? undefined : countryOfBrowserZone()} />;
}
