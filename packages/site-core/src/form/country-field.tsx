import { type ReactNode, useCallback } from "react";
import { countryFromTimezone, useCountryOptions, type CountryOption } from "@simplix-react/ui";

import { SiteAction } from "../action/site-action";

import { SiteComboboxControl, type SiteComboboxOption } from "./combobox";
import { FieldInline } from "./fields";

/** A country as a list of countries needs it; its English name is what a reader of another script may type. */
export type SiteCountry = Pick<CountryOption, "code" | "localName"> & Partial<Pick<CountryOption, "englishName">>;

/** The countries as the options of a list: each by its code, under its name in the reader's language, and found by its English name and its code as well. */
export function countrySelectOptions(countries: readonly SiteCountry[]): SiteComboboxOption<string>[] {
  return countries.map(({ code, localName, englishName }) => ({ value: code, label: localName, keywords: englishName === undefined ? [code] : [englishName, code] }));
}

/** The country of the time zone the browser reports, or undefined where the zone names none. */
export function countryOfBrowserZone(): string | undefined {
  return countryFromTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
}

/** Props for {@link SiteCountryControl}. */
export interface SiteCountryControlProps {
  /** The countries to choose from. An empty list is one still being read. */
  readonly countries: readonly SiteCountry[];
  /** ISO 3166-1 alpha-2 code of the chosen country, or `null`. */
  readonly value: string | null;
  /** Called with the code of the picked country, or with `null` when the reader clears the choice. */
  readonly onValueChange: (code: string | null) => void;
  /** The control's accessible name; the field's visible name stands over it in a `FormField as="group"`. */
  readonly label: string;
  /**
   * The codes of the countries offered first and set apart (the country of the page's language, the one the site
   * stands in), since a list of every country ends far from most readers' own. None is chosen for the reader.
   */
  readonly lead?: readonly string[];
  /**
   * What a typed query finds among the countries, by their codes and in the order to draw them. It is the
   * application's rule for the names people call a country by, which the kit keeps no table of; left out, a country is
   * found by its name, its English name and its code.
   */
  readonly search?: (query: string, countries: readonly SiteCountry[]) => readonly string[];
  readonly placeholder?: string;
  /** What the list says while the typed query finds no country. */
  readonly emptyMessage?: string;
  readonly disabled?: boolean;
  /** Draws the control line in the refusal ink. */
  readonly invalid?: boolean;
  /**
   * Offers the country of the reader's time zone beside the list: the action's accessible name
   * and its glyph, which the product draws. Left out, the field is the list alone.
   */
  readonly detect?: { readonly name: string; readonly glyph: ReactNode };
  /** The country the detect action chooses; `undefined` where it cannot tell, and the action is then left out. */
  readonly detected?: string;
  /** `false` closes the open list, for a screen that closes it itself (a phone's back) and keeps what `onOpenChange` says. The control opens it alone. */
  readonly open?: boolean;
  /** Called with every opening and closing of the list. */
  readonly onOpenChange?: (open: boolean) => void;
}

/** A country chosen from a list the reader narrows by typing, with the way to take the one the reader's time zone names. */
export function SiteCountryControl({ countries, value, onValueChange, label, lead, search, placeholder, emptyMessage, disabled = false, invalid = false, detect, detected, open, onOpenChange }: SiteCountryControlProps) {
  const found = useCallback((query: string) => search?.(query, countries) ?? [], [search, countries]);
  const list = (
    <SiteComboboxControl
      label={label}
      placeholder={placeholder}
      emptyMessage={emptyMessage}
      loading={countries.length === 0}
      value={value}
      options={countrySelectOptions(countries)}
      lead={lead}
      search={search && found}
      onValueChange={onValueChange}
      disabled={disabled}
      invalid={invalid}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
  if (detect === undefined || detected === undefined || disabled) return list;
  return (
    <FieldInline>
      {list}
      <SiteAction id="detectCountry" label={detect.glyph} name={detect.name} tone="secondary" onSelect={() => onValueChange(detected)} />
    </FieldInline>
  );
}

/** Props for {@link SiteCountryField}. */
export type SiteCountryFieldProps = Omit<SiteCountryControlProps, "countries" | "detected">;

/**
 * A country kept as its ISO 3166-1 alpha-2 code: the framework's list of countries, named in the
 * reader's language, drawn as a site list with its search.
 */
export function SiteCountryField(props: SiteCountryFieldProps) {
  const countries = useCountryOptions();
  return <SiteCountryControl {...props} countries={countries} detected={props.detect === undefined ? undefined : countryOfBrowserZone()} />;
}
