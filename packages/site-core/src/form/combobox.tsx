import { FormFields, UIProvider, useUIComponents } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";
import { type ComponentProps, type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { siteComboboxLeadEndStyle, siteComboboxMenuStyle, siteComboboxStyle } from "./combobox.style";
import { type ComboboxOptionWords, comboboxRows } from "./combobox-rows";
import type { SiteSelectOption } from "./select";

/** One option of a {@link SiteComboboxControl}. */
export interface SiteComboboxOption<T extends string> extends SiteSelectOption<T>, ComboboxOptionWords {}

/** Props for {@link SiteComboboxControl}. */
export interface SiteComboboxControlProps<T extends string> {
  /** The options by value; a typed query narrows them by their words. */
  readonly options: readonly SiteComboboxOption<T>[];
  /** The chosen option's value, or `null` while nothing is chosen. */
  readonly value: T | null;
  /** Called with the picked value, or with `null` when the reader clears the choice. */
  readonly onValueChange: (value: T | null) => void;
  /** The control's accessible name; the field's visible name stands over it in a `FormField as="group"`. */
  readonly label: string;
  /**
   * The options offered first, in this order and set apart from the rest, while nothing is typed: the ones most
   * readers of this list look for. They leave their place among the rest, and none is chosen for the reader.
   */
  readonly lead?: readonly T[];
  /**
   * What a typed query finds, by value and in the order to draw it, where the application knows more of its options
   * than their words do (the names people call a country by). Left out, the kit searches the words itself.
   */
  readonly search?: (query: string) => readonly T[];
  /** What the trigger says while nothing is chosen. */
  readonly placeholder?: string;
  /** What the list says while the typed query matches no option. */
  readonly emptyMessage?: string;
  /** The options are still being read: the open list says so in place of `emptyMessage`. */
  readonly loading?: boolean;
  /** Drawn under the option list (a hint that the list is cut, or the way to enter a value of one's own). */
  readonly footer?: ReactNode;
  readonly disabled?: boolean;
  /** Draws the control line in the refusal ink. */
  readonly invalid?: boolean;
}

/**
 * One choice from a list the reader narrows by typing (a company among hundreds). The popover, its
 * search box, its keyboard and its focus are the framework combobox field's; the kit draws the
 * trigger as a site select, the list and its rows as a site select's, and names the control by
 * `label`, which the framework hides from sight. The kit narrows the list itself: a query finds an
 * option by any part of its label and by the start of a word of its `keywords`, whatever the case,
 * the width and the accents, and a Korean syllable still being typed finds what it is the start of.
 * An application with a rule of its own hands it over as `search`.
 */
export function SiteComboboxControl<T extends string>({ options, value, onValueChange, label, lead, search, placeholder, emptyMessage, loading, footer, disabled = false, invalid = false }: SiteComboboxControlProps<T>) {
  const wrapper = useRef<HTMLDivElement>(null);
  // The framework trigger takes no invalid state of its own (only an `error` message, which draws a line this control does not), so the state reaches assistive technology as `aria-invalid` on the trigger.
  useEffect(() => {
    const trigger = wrapper.current?.querySelector('[role="combobox"]');
    if (invalid) trigger?.setAttribute("aria-invalid", "true");
    else trigger?.removeAttribute("aria-invalid");
  });
  const { Popover } = useUIComponents();
  // The list opens outside this control's element, so the popover it opens in carries the part the design draws.
  const overrides = useMemo(
    () => ({
      Popover: { ...Popover, Content: (props: ComponentProps<typeof Popover.Content>) => <Popover.Content {...props} {...partAttributes(siteComboboxMenuStyle, {})} /> },
    }),
    [Popover],
  );
  const [query, setQuery] = useState("");
  const { rows, leadEnd } = useMemo(() => comboboxRows(options, query, lead, search), [options, query, lead, search]);
  return (
    <div ref={wrapper} {...partAttributes(siteComboboxStyle, { invalid })}>
      <UIProvider overrides={overrides}>
        <FormFields.ComboboxField<T>
          layout="hidden"
          label={label}
          value={value}
          onChange={(next) => {
            // A pick closes the list without telling the search it was emptied.
            setQuery("");
            onValueChange(next);
          }}
          // The rows are narrowed here: the framework shows them as they are handed.
          serverSearch
          onSearch={setQuery}
          options={rows.map((option) => ({
            value: option.value,
            label: option.label,
            icon: option.value === leadEnd ? <span aria-hidden="true" {...slotAttributes(siteComboboxLeadEndStyle, {})} /> : undefined,
          }))}
          loading={loading}
          placeholder={placeholder}
          emptyMessage={emptyMessage}
          footer={footer}
          disabled={disabled}
        />
      </UIProvider>
    </div>
  );
}
