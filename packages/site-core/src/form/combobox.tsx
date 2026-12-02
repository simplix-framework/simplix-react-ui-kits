import { FormFields } from "@simplix-react/ui";
import { partAttributes } from "@simplix-react/ui/design";
import { type ReactNode, useEffect, useRef } from "react";

import { siteComboboxStyle } from "./combobox.style";
import type { SiteSelectOption } from "./select";

/** Props for {@link SiteComboboxControl}. */
export interface SiteComboboxControlProps<T extends string> {
  /** The options by value; a typed query narrows them by their words. */
  readonly options: readonly SiteSelectOption<T>[];
  /** The chosen option's value, or `null` while nothing is chosen. */
  readonly value: T | null;
  /** Called with the picked value, or with `null` when the reader clears the choice. */
  readonly onValueChange: (value: T | null) => void;
  /** The control's accessible name; the field's visible name stands over it in a `FormField as="group"`. */
  readonly label: string;
  /** What the trigger says while nothing is chosen. */
  readonly placeholder?: string;
  /** What the list says while the typed query matches no option. */
  readonly emptyMessage?: string;
  /** Drawn under the option list (a hint that the list is cut, or the way to enter a value of one's own). */
  readonly footer?: ReactNode;
  readonly disabled?: boolean;
  /** Draws the control line in the refusal ink. */
  readonly invalid?: boolean;
}

/**
 * One choice from a list the reader narrows by typing (a company among hundreds). The popover, its
 * search box, its keyboard and its focus are the framework combobox field's; the kit draws the
 * trigger as a site select and names the control by `label`, which the framework hides from sight.
 */
export function SiteComboboxControl<T extends string>({ options, value, onValueChange, label, placeholder, emptyMessage, footer, disabled = false, invalid = false }: SiteComboboxControlProps<T>) {
  const wrapper = useRef<HTMLDivElement>(null);
  // The framework trigger takes no invalid state of its own (only an `error` message, which draws a line this control does not), so the state reaches assistive technology as `aria-invalid` on the trigger.
  useEffect(() => {
    const trigger = wrapper.current?.querySelector('[role="combobox"]');
    if (invalid) trigger?.setAttribute("aria-invalid", "true");
    else trigger?.removeAttribute("aria-invalid");
  });
  return (
    <div ref={wrapper} {...partAttributes(siteComboboxStyle, { invalid })}>
      <FormFields.ComboboxField<T>
        layout="hidden"
        label={label}
        value={value}
        onChange={onValueChange}
        options={options.map((option) => ({ value: option.value, label: option.label }))}
        placeholder={placeholder}
        emptyMessage={emptyMessage}
        footer={footer}
        disabled={disabled}
      />
    </div>
  );
}
