import { useId, type ReactNode } from "react";
import { type CalendarDayState, DatePicker, TimePicker, type TimeValue } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { FormField } from "./fields";
import { siteDateStyle, siteTimeStyle } from "./date-time.style";

/** Props for {@link SiteDateControl}. */
export interface SiteDateControlProps {
  /** The chosen day, or `null` while there is none. */
  readonly value: Date | null;
  /** Called with the day the reader chose, or with `null` when the choice is cleared. */
  readonly onValueChange: (value: Date | null) => void;
  /** The id of the trigger, which a label names through `htmlFor`. */
  readonly id?: string;
  /** What the trigger says while no day is chosen. */
  readonly placeholder?: string;
  /** The language of the calendar ("ko", "en", "ja"). */
  readonly locale?: string;
  readonly minDate?: Date;
  readonly maxDate?: Date;
  /**
   * The days that cannot be picked and the days to mark, each with its reason, asked with the day at
   * its local midnight. A closed day is dim and takes no press, a marked one carries a dot, and the
   * reasons stand under the month.
   */
  readonly dayState?: (date: Date) => CalendarDayState | undefined;
  /** Draws the way to take the choice back. */
  readonly clearable?: boolean;
  readonly disabled?: boolean;
  /** Whether the calendar is open, for a screen that closes it itself (a phone's back) and keeps what `onOpenChange` says; left out, the control holds it. */
  readonly open?: boolean;
  /** Called with every opening and closing the reader asks for. */
  readonly onOpenChange?: (open: boolean) => void;
}

/**
 * A day chosen from a calendar. The calendar, its keyboard and its focus are the framework date
 * picker's; the kit draws the trigger on the control line.
 */
export function SiteDateControl({ value, onValueChange, id, placeholder, locale, minDate, maxDate, dayState, clearable, disabled, open, onOpenChange }: SiteDateControlProps) {
  return (
    <div {...slotAttributes(siteDateStyle, {})}>
      <DatePicker
        id={id}
        value={value ?? undefined}
        onChange={(day) => onValueChange(day ?? null)}
        placeholder={placeholder}
        locale={locale}
        minDate={minDate}
        maxDate={maxDate}
        dayState={dayState}
        clearable={clearable}
        disabled={disabled}
        open={open}
        onOpenChange={onOpenChange}
      />
    </div>
  );
}

/** Props for {@link SiteDateField}. */
export interface SiteDateFieldProps extends Omit<SiteDateControlProps, "id"> {
  /** The field's name over the control. */
  readonly label: ReactNode;
  /** Any note under the control. */
  readonly children?: ReactNode;
}

/** A day under its name: the name names the trigger, and pressing it opens the calendar. */
export function SiteDateField({ label, children, ...control }: SiteDateFieldProps) {
  return (
    <FormField label={label}>
      <SiteDateControl {...control} />
      {children}
    </FormField>
  );
}

/** Props for {@link SiteTimeControl}. */
export interface SiteTimeControlProps {
  /** The chosen time of day, or `null` while there is none: the boxes stand empty. */
  readonly value: TimeValue | null;
  /** Called with a whole time after every change. */
  readonly onValueChange: (value: TimeValue) => void;
  /** The id of the element that names the control: its boxes are a group with no single label. */
  readonly labelledBy?: string;
  /** A 12-hour clock with the half of the day beside it; `false` for a 24-hour clock. */
  readonly hour12?: boolean;
  /** The step between the minutes of the list; typing and stepping take any minute. */
  readonly minuteStep?: number;
  readonly minTime?: TimeValue;
  readonly maxTime?: TimeValue;
  readonly disabled?: boolean;
}

/**
 * A time of day typed or stepped in hour and minute boxes. The boxes, their keyboard and their
 * lists are the framework time picker's; the kit draws the row on the control line, as wide as
 * its column and never narrower than what it holds.
 */
export function SiteTimeControl({ value, onValueChange, labelledBy, hour12, minuteStep, minTime, maxTime, disabled }: SiteTimeControlProps) {
  return (
    <div {...slotAttributes(siteTimeStyle, {})}>
      <TimePicker
        aria-labelledby={labelledBy}
        value={value}
        onChange={onValueChange}
        hour12={hour12}
        minuteStep={minuteStep}
        minTime={minTime}
        maxTime={maxTime}
        disabled={disabled}
      />
    </div>
  );
}

/** Props for {@link SiteTimeField}. */
export interface SiteTimeFieldProps extends Omit<SiteTimeControlProps, "labelledBy"> {
  /** The field's name over the control, which names its boxes as a group. */
  readonly label: ReactNode;
  /** Any note under the control. */
  readonly children?: ReactNode;
}

/** A time of day under its name. */
export function SiteTimeField({ label, children, ...control }: SiteTimeFieldProps) {
  const labelId = useId();
  return (
    <FormField as="group" label={<span id={labelId}>{label}</span>}>
      <SiteTimeControl {...control} labelledBy={labelId} />
      {children}
    </FormField>
  );
}
