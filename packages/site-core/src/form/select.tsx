import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";
import { useRef } from "react";

import { siteSelectHeadingStyle, siteSelectMenuStyle, siteSelectOptionNoteStyle, siteSelectOptionStyle, siteSelectStyle, siteSelectValueStyle } from "./select.style";

/** One option of a {@link SiteSelect}. */
export interface SiteSelectOption<T extends string> {
  readonly value: T;
  /** The option's words, in the list and on the trigger once chosen. */
  readonly label: string;
  /**
   * What the trigger shows once the option is chosen, where the list's words are longer than the
   * trigger has room for (a calling code beside a number, where the list also names the country).
   */
  readonly short?: string;
  /**
   * What is to be known before the option is chosen, in a line under its words in the list and part of
   * what a screen reader says of it. The trigger does not show it.
   */
  readonly note?: string;
  readonly disabled?: boolean;
}

/** Props for {@link SiteSelect}. */
export interface SiteSelectProps<T extends string> {
  readonly options: readonly SiteSelectOption<T>[];
  readonly value: T | null;
  readonly onValueChange: (value: T) => void;
  /** The control's accessible name; the field's visible name stands over it in a `FormField as="group"`. */
  readonly label: string;
  /**
   * What is being chosen for, as the first line of the open list. The list opens upwards where it finds no
   * room below, over the name that stands above the control: a control whose name a reader needs while
   * choosing (the item of a matching) says it here.
   */
  readonly heading?: string;
  /** What the trigger says while nothing is chosen. */
  readonly placeholder?: string;
  readonly size?: "md" | "sm";
  /** Stretches the trigger over its column. */
  readonly block?: boolean;
  /**
   * Keeps the trigger as wide as its words in a row it shares with another control (a calling code
   * beside its number), so the row's other control gives the width and the value is not cut.
   */
  readonly fit?: boolean;
  /**
   * The option the list opens at while nothing is chosen: it stands in the middle of the open list and the keyboard
   * starts from it (a birth year among a hundred and twenty, the newest first). It says where the list opens and is
   * never a value: nothing is chosen, marked or reported for it. Left out, the list opens at its first option.
   */
  readonly opensAt?: T;
  readonly disabled?: boolean;
  /** Whether the list is open, for a screen that closes it itself (a phone's back) and keeps what `onOpenChange` says; left out, the control holds it. */
  readonly open?: boolean;
  /** Called with every opening and closing the reader asks for. */
  readonly onOpenChange?: (open: boolean) => void;
}

/** Scrolls the open list, and nothing around it, so that the option stands in its middle. */
function centreInList(option: HTMLElement, list: HTMLElement): void {
  for (let box = option.parentElement; box !== null; box = box === list ? null : box.parentElement) {
    if (box.scrollHeight <= box.clientHeight) continue;
    const above = option.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTop += above - (box.clientHeight - option.offsetHeight) / 2;
  }
}

/**
 * One choice from a list that opens under the trigger (a country, a reason). The list, its keyboard
 * and its focus are the framework select's; the kit draws the trigger, the list and the options.
 * The trigger shows the chosen option's words itself, so it reads the same before and after the
 * page hydrates.
 */
export function SiteSelect<T extends string>({ options, value, onValueChange, label, heading, placeholder, size, block = false, fit = false, opensAt, disabled = false, open, onOpenChange }: SiteSelectProps<T>) {
  const chosen = options.find((option) => option.value === value);
  const place = useRef<HTMLDivElement>(null);
  // The framework's list puts the focus on its first option once it stands in its place, which is the moment the
  // focus and the scroll are taken on to `opensAt`. From then on both are the reader's.
  const opening = useRef(false);
  const items = options.map((option) => (
    <SelectItem key={option.value} ref={option.value === opensAt ? place : undefined} {...partAttributes(siteSelectOptionStyle, {})} value={option.value} disabled={option.disabled === true}>
      {option.label}
      {option.note ? (
        <>
          {" "}
          <span {...slotAttributes(siteSelectOptionNoteStyle, {})}>{option.note}</span>
        </>
      ) : null}
    </SelectItem>
  ));
  return (
    <Select
      // An empty text is the select's own word for nothing chosen. Left out, the select kept its state itself until the
      // first pick, and a control that is handed one afterwards showed no words.
      value={chosen?.value ?? ""}
      disabled={disabled}
      open={open}
      onOpenChange={(opens) => {
        opening.current = opens && chosen === undefined && opensAt !== undefined;
        onOpenChange?.(opens);
      }}
      onValueChange={(next) => {
        const picked = options.find((option) => option.value === next);
        if (picked !== undefined) onValueChange(picked.value);
      }}
    >
      <SelectTrigger {...partAttributes(siteSelectStyle, { size, block, fit })} aria-label={label}>
        <SelectValue {...slotAttributes(siteSelectValueStyle, { placeholder: chosen === undefined })} placeholder={placeholder}>
          {chosen?.short ?? chosen?.label}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        {...partAttributes(siteSelectMenuStyle, {})}
        onFocus={(event) => {
          if (!opening.current || place.current === null) return;
          opening.current = false;
          place.current.focus({ preventScroll: true });
          centreInList(place.current, event.currentTarget);
        }}
      >
        {heading ? (
          <SelectGroup>
            <SelectLabel {...partAttributes(siteSelectHeadingStyle, {})}>{heading}</SelectLabel>
            {items}
          </SelectGroup>
        ) : (
          items
        )}
      </SelectContent>
    </Select>
  );
}
