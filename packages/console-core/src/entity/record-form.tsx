import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { getValidationErrors } from "@simplix-react/api";
import { useTranslation } from "@simplix-react/i18n/react";
import { ActionBar, Button, CrudForm, Flex, Heading, Stack, StepIndicator, Tabs, TabsContent, TabsList, Text, useOpenDialogCount, useUnsavedChanges } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";
import { CheckIcon, ChevronsDownUpIcon, ChevronsUpDownIcon } from "lucide-react";

import { CountedTab } from "../layout/page-tabs";
import { useSteadyDialogHeight } from "../layout/use-steady-dialog-height";
import { useFocusedFieldInSight } from "./use-focused-field-in-sight";
import { RecordNote, RecordNotices, RecordVerbButton, RefusalNotice, verbAsBarAction, verbAsBarStandard, type RecordNotice, type RecordVerb } from "./record-blocks";
import { FormErrorSummary } from "./form-error-summary";
import { RecordFieldOwnerContext, RecordFormReportContext, type RecordFieldReport } from "./record-form-busy";
import { PACKAGE_NAMESPACE } from "./locales";
import { formMoreStyle, formProgressStyle, formSectionDescriptionStyle, formStatusCountStyle, formStatusStyle, formStickyStyle } from "./record-form.style";
import { RecordFieldInfoButton } from "./record-field-info";
import { fieldErrorText, RecordFieldView } from "./record-form-fields";
import { RecordBadgeRow, RecordFoldSection } from "./record-form-fold";
import { formFoldAllStyle } from "./record-form-fold.style";
import { RecordSettingRow, RecordSettingRows } from "./record-form-setting-row";
import { RecordFormReview, type RecordFormStepOptions } from "./record-form-steps";
import { stepFlowStyle } from "./record-form-steps.style";
import { isSessionExpiry } from "./session-expiry";
import { failureKind, failureSentence, useSubmitRefusal } from "./submit-refusal";
import { useUnsavedInput } from "./unsaved-input";
import { fieldShown, firstMissingRequired, formFieldErrors, infoOf, initialFieldValue, missingRequired, requiredProgress, saidAtOnce, sectionFieldsDrawn, sentencesTogether, unitWord } from "./record-form-rules";
import type { RecordFieldNotice, RecordFormField, RecordFormSection, RecordMarkTone } from "./record-form-types";

export type { RecordFieldOffer, RecordFormField, RecordFormPart, RecordFormSection, RecordOption } from "./record-form-types";
export type { RecordFormStepOptions } from "./record-form-steps";
export type { RecordFieldNotice, RecordMarkTone, RecordSectionState } from "./record-form-types";

type Values = Record<string, unknown>;

/**
 * The values a form starts with, by field key.
 *
 * @param sections the form's sections
 */
export function initialValues(sections: readonly RecordFormSection[]): Values {
  const values: Values = {};
  for (const section of sections) {
    for (const field of section.fields) {
      values[field.key] = initialFieldValue(field);
      if (field.kind === "number" && field.units) values[field.units.key] = field.units.value;
    }
  }
  return values;
}

/**
 * Whether any value of a form differs from the one it started with. Values are compared by their
 * JSON, since a field's value may be a list or a per-language map; a key the baseline never held
 * (a field a later section draws) is not a change.
 *
 * @param baseline the values the form started with
 * @param values the values as they stand
 */
export function valuesChanged(baseline: Readonly<Record<string, unknown>>, values: Readonly<Record<string, unknown>>): boolean {
  return Object.keys(values).some((key) => key in baseline && JSON.stringify(values[key]) !== JSON.stringify(baseline[key]));
}

/**
 * The keys of the fields whose value, or unit, differs from the baseline, in declaration order. A
 * unit is folded into the field it belongs to, so an amount and its unit changed together name the
 * field once; a field with `changeMark: false` is left out.
 *
 * @param sections the form's sections
 * @param baseline the values the form started with
 * @param values the values as they stand
 */
export function changedFields(sections: readonly RecordFormSection[], baseline: Readonly<Record<string, unknown>>, values: Readonly<Record<string, unknown>>): string[] {
  const differs = (key: string) => key in baseline && JSON.stringify(values[key]) !== JSON.stringify(baseline[key]);
  return sections.flatMap((section) =>
    section.fields.filter((field) => field.changeMark !== false && (differs(field.key) || (field.kind === "number" && field.units !== undefined && differs(field.units.key)))).map((field) => field.key),
  );
}

/**
 * A number field's amount and unit label at the baseline: the label of the unit option the baseline
 * held, else the field's own `unit`.
 *
 * @param field the field
 * @param baseline the values the form started with
 */
export function previousValueOf(field: RecordFormField, baseline: Readonly<Record<string, unknown>>): { readonly amount: number | null; readonly unit: string } | undefined {
  if (field.kind !== "number") return undefined;
  const amount = (baseline[field.key] as number | null | undefined) ?? null;
  if (!field.units) return { amount, unit: unitWord(field.unit, amount) };
  const held = baseline[field.units.key];
  return { amount, unit: field.units.options.find((option) => option.value === held)?.label ?? String(held ?? "") };
}

/**
 * Where a field's focus lands, in order: the control that opens a choice, a typed input, then anything focusable. The
 * unit of an amount and the language of a multilingual text are chosen beside what is typed, so the focus passes them.
 */
const FOCUS_ORDER = ["[role='combobox']:not([data-part='console-unit-select'], [data-part='field-language-inset-trigger'])", "input:not([type='hidden']), textarea, select", "button, [tabindex]:not([tabindex='-1'])"] as const;

/**
 * Moves the focus to the control of a field, after the error marks have been drawn.
 *
 * @param key - The field's key, as its wrapper's `data-record-field` carries it.
 */
function focusField(key: string | undefined): void {
  if (!key || typeof document === "undefined") return;
  requestAnimationFrame(() => {
    const wrapper = document.querySelector(`[data-record-field="${CSS.escape(key)}"]`);
    // A file that could not be uploaded is gone to at the control that sends it again, the first of its row.
    const failed = wrapper?.querySelector<HTMLElement>("[data-status='error'] button:not(:disabled):not([aria-disabled='true'])");
    // A field of several cells is gone into at the cell that is refused.
    const marked = wrapper?.querySelector<HTMLElement>("input[aria-invalid='true'], textarea[aria-invalid='true'], [role='combobox'][aria-invalid='true']");
    // The control that edits the field comes first: a chosen value's remove button sits ahead of it
    // in a multi choice, and focusing that would let the next Enter drop the value.
    const control = failed ?? marked ?? FOCUS_ORDER.map((selector) => wrapper?.querySelector<HTMLElement>(selector)).find(Boolean);
    control?.focus();
    // A field refused as a whole, with no cell of its own to show, is brought into view whole, and at its message where it is too high for that.
    const said = failed || marked ? null : messageOf(wrapper);
    const place = said ? (tooHigh(wrapper) ? said : wrapper) : (placeOf(control, wrapper) ?? wrapper);
    place?.scrollIntoView({ block: "center" });
    // A tab that opens for the refusal goes on growing over the field after its first frame: looked at once more,
    // unless the reader has gone on to another control.
    const focused = document.activeElement;
    setTimeout(() => {
      if (place?.isConnected && document.activeElement === focused && !inSight(place)) place.scrollIntoView({ block: "center" });
    }, FIELD_SETTLED_MS);
  });
}

/** How long a tab or a folded section that was just opened may still move its fields. */
const FIELD_SETTLED_MS = 300;

/** Whether the middle of a part stands in what is seen of the form. */
function inSight(part: Element): boolean {
  const { top, bottom } = part.getBoundingClientRect();
  const body = part.closest("[data-crud-slot=body]")?.getBoundingClientRect();
  const middle = (top + bottom) / 2;
  return middle >= Math.max(0, body?.top ?? 0) && middle <= Math.min(window.innerHeight, body?.bottom ?? window.innerHeight);
}

/**
 * What is brought to the middle of the screen for the control the focus went to: the field, or, of a
 * field the screen itself draws (`part`), the cell inside it. Such a part can stand higher than the
 * screen, and its middle then shows other cells than the refused one. The control itself stands in for
 * the cell of a field too high for the screen that frames its cells in none.
 *
 * @param control - The control that took the focus.
 * @param wrapper - The frame of the field the reader is taken to.
 */
function placeOf(control: HTMLElement | null | undefined, wrapper: Element | null): Element | null | undefined {
  const cell = control?.closest("[data-record-field]");
  if (cell && cell !== wrapper) return cell;
  return wrapper && tooHigh(wrapper) ? control : wrapper;
}

/** Whether a field stands higher than what is seen of the form at once: the body that scrolls it, less the foot that stays over its end. */
function tooHigh(wrapper: Element | null): boolean {
  if (!wrapper) return false;
  const body = wrapper.closest<HTMLElement>("[data-crud-slot=body]");
  const seen = body && body.clientHeight > 0 && body.scrollHeight > body.clientHeight ? body.clientHeight : window.innerHeight;
  return wrapper.getBoundingClientRect().height > seen;
}

/** The refusal a field draws under itself, which its frame names as its description; nothing where the field was not refused as a whole. */
function messageOf(wrapper: Element | null): HTMLElement | null {
  const frame = wrapper?.querySelector("fieldset[aria-describedby]");
  const id = frame?.getAttribute("aria-describedby")?.split(" ").find((one) => one.endsWith("-status"));
  return id ? document.getElementById(id) : null;
}

/**
 * Moves the focus to the control of the first field the form draws, where the form opens: the
 * field is at the form's top, so nothing is scrolled.
 *
 * @param key - The field's key, as its wrapper's `data-record-field` carries it.
 */
function focusFirstField(key: string): void {
  requestAnimationFrame(() => {
    const wrapper = document.querySelector(`[data-record-field="${CSS.escape(key)}"]`);
    FOCUS_ORDER.map((selector) => wrapper?.querySelector<HTMLElement>(selector)).find(Boolean)?.focus({ preventScroll: true });
  });
}

/**
 * A refusal the page's own check raised before any request went out. It carries the refused fields
 * in the shape of a server's validation answer (`errors`), so the form marks them the same way, and
 * is marked as a check so the banner heads it as one and not as the server's refusal.
 */
export class ClientRefusal extends Error {
  /** The marker the form reads, a property and not the class so a second copy of the package still reads it. */
  readonly clientCheck = true as const;
  readonly errors: readonly { readonly field: string; readonly message: string; readonly label?: string }[];

  constructor(errors: readonly { readonly field: string; readonly message: string; readonly label?: string }[], message?: string) {
    super(message ?? errors[0]?.message ?? "");
    this.name = "ClientRefusal";
    this.errors = errors;
  }
}

/** Whether a refusal was raised by the page's own check rather than answered by the server. */
export function isClientRefusal(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { clientCheck?: unknown }).clientCheck === true;
}

/** What a refused submit left behind: who refused it, its message, and the fields it named. */
export interface SubmitRefusal {
  /** Who refused: the page's own check before any request, or the server's answer. */
  readonly source: "client" | "server";
  /**
   * Whether the server refused, or was not reached, or broke ({@link failureKind}); absent for a
   * refusal. What is said then is that the save could not be confirmed, not that it was refused.
   */
  readonly failure?: "unreachable" | "broken";
  /** Set where the ended session refused it, which is over once the reader signs in again ({@link dropSignedOutRefusals}). */
  readonly signedOut?: true;
  /** The refusal's own sentence, in the reader's language; absent when it marked fields of the form instead. */
  readonly message?: string;
  /** The server's message per refused field, keyed by the form field it belongs to. */
  readonly fields: Readonly<Record<string, string>>;
  /** What the server calls each refused field, for a field the form does not draw. */
  readonly labels: Readonly<Record<string, string>>;
  /** The server's message per field path as it named it, which a part of the form reads its own cells from. */
  readonly paths: Readonly<Record<string, string>>;
  /** The form field each path belongs to, by the path. */
  readonly keys: Readonly<Record<string, string>>;
}

/**
 * The form field a refused server field belongs to: the field of the same key, the localized
 * field it is the plain half of (`roleName` for `roleNameI18n`), or the field it is one part of
 * (`roleNameI18n.en`, one language of `roleNameI18n`; `cards[1].label`, one cell of the rows of
 * `cards`). A field the form does not draw keeps its key.
 *
 * @param field the field the server names
 * @param fieldKeys the keys of the fields the form draws
 */
export function refusedFieldKey(field: string, fieldKeys: readonly string[]): string {
  if (fieldKeys.includes(field)) return field;
  if (fieldKeys.includes(`${field}I18n`)) return `${field}I18n`;
  const head = (field.split(".")[0] ?? field).replace(/\[\d+\]$/, "");
  return fieldKeys.includes(head) ? head : field;
}

/**
 * The form field a refusal belongs to when the server names a field the form does not draw: the
 * one drawn field that carries the label the server gave the refused field. A server checks a
 * value it derives from an input (a registration number with its separators removed) and names the
 * refusal after the derived property, under the input's own label. A label two drawn fields share
 * names neither.
 *
 * @param label what the server calls the refused field
 * @param fieldLabels the label of each field the form draws, by its key
 */
export function fieldNamedBy(label: string | undefined, fieldLabels: Readonly<Record<string, string>> | undefined): string | undefined {
  if (!label || !fieldLabels) return undefined;
  const named = Object.keys(fieldLabels).filter((key) => fieldLabels[key] === label);
  return named.length === 1 ? named[0] : undefined;
}

/**
 * Reads a refused submit. A server field is matched to the form field it belongs to
 * ({@link refusedFieldKey}), and one the form does not draw to the drawn field its label names
 * ({@link fieldNamedBy}). A refusal that marks no drawn field is told by its sentence: what the
 * server said of each field it named, led by the name it gave that field, else its own sentence.
 *
 * @param error what the submit rejected with
 * @param fieldKeys the keys of the fields the form draws
 * @param fieldLabels the label of each drawn field, by its key
 * @param owners the field each unit key belongs to
 * @param t the translate function of the kit's entity catalog, for a server that was not reached or broke
 */
export function refusalOf(error: unknown, fieldKeys: readonly string[], fieldLabels?: Readonly<Record<string, string>>, owners?: Readonly<Record<string, string>>, t: (key: string) => string = (key) => key): SubmitRefusal {
  const invalid = getValidationErrors(error) ?? [];
  const fields: Record<string, string> = {};
  const labels: Record<string, string> = {};
  const paths: Record<string, string> = {};
  const keys: Record<string, string> = {};
  for (const one of invalid) {
    const own = refusedFieldKey(one.field, fieldKeys);
    const key = fieldKeys.includes(own) ? own : (owners?.[own] ?? fieldNamedBy(one.label, fieldLabels) ?? own);
    if (!paths[one.field]) paths[one.field] = one.message;
    keys[one.field] = key;
    if (!fields[key]) fields[key] = one.message;
    if (one.label && !labels[key]) labels[key] = one.label;
  }
  const drawn = Object.keys(fields).some((key) => fieldKeys.includes(key));
  const named = sentencesTogether([...new Set(invalid.map((one) => (one.label && one.label !== one.field ? `${one.label}: ${one.message}` : one.message)).filter((said) => said.length > 0))]);
  return { source: isClientRefusal(error) ? "client" : "server", failure: failureKind(error), ...(isSessionExpiry(error) ? { signedOut: true as const } : {}), message: drawn ? undefined : named || failureSentence(error, t), fields, labels, paths, keys };
}

/** The field key each unit key belongs to. */
export function unitOwners(sections: readonly RecordFormSection[]): Readonly<Record<string, string>> {
  return Object.fromEntries(sections.flatMap((section) => section.fields.flatMap((field) => (field.kind === "number" && field.units ? [[field.units.key, field.key]] : []))));
}

/** The label of each field the sections draw, by its key. */
export function fieldLabelsOf(sections: readonly RecordFormSection[]): Record<string, string> {
  return Object.fromEntries(sections.flatMap((section) => section.fields.map((field) => [field.key, field.label])));
}

/**
 * The catalog key of the sentence that heads the notice of a refused save, for a refusal that marks
 * no field of the form: the page's own check, the server refusing the whole with a reason, or a
 * save nobody can say went through. A refusal that marks fields draws no notice: the summary of
 * the fields to change is the one telling of it.
 */
export function refusalTitleKey(refusal: SubmitRefusal): "recordForm.refusedCheck" | "recordForm.refusedWhole" | "recordForm.unconfirmed" {
  if (refusal.failure !== undefined) return "recordForm.unconfirmed";
  return refusal.source === "client" ? "recordForm.refusedCheck" : "recordForm.refusedWhole";
}

/** Whether a refusal is told by a notice, since it marks no field the form draws. */
export function refusalStandsAlone(refusal: SubmitRefusal): boolean {
  return refusal.message !== undefined || Object.keys(refusal.fields).length === 0;
}

/** The fields of a form's sections with their values, shared by {@link RecordForm} and {@link SettingsForm}. */
export function useRecordFormValues(sections: readonly RecordFormSection[], derive?: RecordFormProps["derive"], written?: RecordFormProps["written"], fieldErrors?: RecordFormProps["fieldErrors"]) {
  const [values, setValues] = useState<Values>(() => initialValues(sections));
  // The values the form measures its change against: what it opened with, until a save moves it.
  const [baseline, setBaseline] = useState<Values>(() => initialValues(sections));
  // What the screen writes after a read is applied once per key, over the values as they stand at
  // that moment and not as they stood when the read was asked for.
  const writtenKey = written?.key;
  const writing = useRef(written);
  writing.current = written;
  useEffect(() => {
    const write = writing.current;
    if (writtenKey === undefined || !write) return;
    setValues((current) => {
      const patch = write.values(current);
      return patch ? { ...current, ...patch } : current;
    });
  }, [writtenKey]);
  const [shown, setShown] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  // What the fields say of the files they were given, by who says it (`RecordFormReportContext`).
  const [reports, setReports] = useState<Readonly<Record<string, RecordFieldReport>>>({});
  const report = useCallback((source: string, said: RecordFieldReport | undefined) => {
    setReports((current) => {
      if (said) return { ...current, [source]: said };
      return source in current ? Object.fromEntries(Object.entries(current).filter(([one]) => one !== source)) : current;
    });
  }, []);
  const reported = Object.values(reports);
  const failedKeys = new Set(reported.filter((one) => one.state === "failed").map((one) => one.key));
  const errors = formFieldErrors(sections, values);
  // The screen's messages count for the fields drawn now only: a key no drawn field holds is not the reader's to fix.
  const drawnKeys = [...new Set(sections.flatMap((section) => section.fields.filter((field) => fieldShown(field, values)).map((field) => field.key)))];
  const said = fieldErrors?.(values) ?? {};
  // A file that could not be uploaded comes before what the screen says of the value, which holds none because of it.
  const standing = Object.fromEntries(
    drawnKeys.flatMap((key) => {
      const message = failedKeys.has(key) ? t("recordForm.errors.uploadFailed") : said[key];
      return message ? [[key, message]] : [];
    }),
  ) as Readonly<Record<string, string>>;
  // The first letter of an address is no address yet: what the screen says of the field being typed in waits until the
  // reader leaves it or asks to save. One already on screen goes as it is corrected, and comes back as it is broken again.
  const [typedIn, setTypedIn] = useState<string>();
  const waiting = !shown && typedIn !== undefined && !failedKeys.has(typedIn) ? typedIn : undefined;
  const liveErrors = waiting !== undefined && waiting in standing ? Object.fromEntries(Object.entries(standing).filter(([key]) => key !== waiting)) : standing;
  const alerts = drawnKeys.filter((key) => liveErrors[key] !== undefined || saidAtOnce(errors[key]));
  const missing = drawnKeys.filter((key) => errors[key] !== undefined || standing[key] !== undefined);
  return {
    values,
    /** The values the form opened with, or the ones last given to `rebase`. */
    baseline: baseline as Readonly<Record<string, unknown>>,
    /** The keys of the fields that differ from the baseline, in declaration order. */
    changed: changedFields(sections, baseline, values) as readonly string[],
    /** Takes the given values as the new baseline, after a save. */
    rebase: (next: Readonly<Record<string, unknown>>) => setBaseline({ ...next }),
    set: (key: string, value: unknown) =>
      setValues((current) => {
        const next = { ...current, [key]: value };
        // What the change writes into other fields is part of the same change, so no render shows
        // the new value beside what the old one had written.
        const written = derive?.(next, key);
        return written ? { ...next, ...written } : next;
      }),
    /** The keys of the fields that refuse their value, in drawing order. */
    missing,
    /** Why each refused field refuses it. */
    errors,
    /** The screen's message for each drawn field it refuses ({@link RecordFormProps.fieldErrors}), the one being typed in left out until the reader leaves it. */
    liveErrors,
    /** Tells the form which field the focus came to, and that it left. */
    focus: (key: string | undefined) => setTypedIn(key !== undefined && standing[key] === undefined ? key : undefined),
    /** The keys that show an error before any submit: a live message or a number the field does not take, in drawing order. */
    alerts,
    /**
     * Marks the refused fields and moves the focus to the first of them; `within` limits the move to
     * the fields a stepped form is drawing, since the others are not on the screen to be focused.
     */
    showErrors: (within?: readonly string[]) => {
      setShown(true);
      setAttempts((count) => count + 1);
      focusField((within ? missing.filter((key) => within.includes(key)) : missing)[0]);
    },
    /**
     * Takes the reader to a field that shows an error without claiming an attempt to finish: the
     * foldable section around it opens, as it does at a submit, and the focus moves to the field.
     * The summary of a submit stays as it is.
     */
    reveal: (key: string) => {
      setAttempts((count) => count + 1);
      focusField(key);
    },
    errorsShown: shown,
    /** How many times the reader tried to finish, which a foldable section opens again on while an error inside stands. */
    attempts,
    /** Counts an attempt to finish that goes out to the screen, whose refusal may come back later. */
    attempt: () => setAttempts((count) => count + 1),
    /** Takes what a field says of a file it was given ({@link RecordFormReportContext}). */
    report,
    /** Whether a file is on its way, which the save waits for. */
    uploading: reported.some((one) => one.state === "busy"),
    /** The keys of the fields a file stands in that could not be uploaded. */
    failedKeys: failedKeys as ReadonlySet<string>,
    /** The keys of the fields whose file is on its way, could not be uploaded or can still be put back: they stay mounted, since what they hold is in no value. */
    unsettledKeys: [...new Set(reported.map((one) => one.key))] as readonly string[],
    /** The keys of the fields a stored file was taken out of and can still be put back to. */
    heldKeys: [...new Set(reported.filter((one) => one.state === "held").map((one) => one.key))] as readonly string[],
  };
}

type RecordFormValues = ReturnType<typeof useRecordFormValues>;

/** Whether the form shows an error on the field: its own check once errors are shown, or what the server refused. */
function errorShownOn(form: RecordFormValues, refusal: SubmitRefusal | undefined, key: string): boolean {
  return (form.errorsShown && form.errors[key] !== undefined) || refusal?.fields[key] !== undefined || form.alerts.includes(key);
}

/** The keys of the drawn fields that show an error now, in drawing order. */
function erringKeys(sections: readonly RecordFormSection[], form: RecordFormValues, refusal: SubmitRefusal | undefined): string[] {
  const keys = sections.flatMap((section) => sectionFieldsDrawn(section, form.values).map((field) => field.key));
  return [...new Set(keys)].filter((key) => errorShownOn(form, refusal, key));
}

/** Draws form sections against their values; for a form inside something else (a dialog). */
export function RecordFormSections({
  sections,
  form,
  flat = false,
  refusal,
  fieldNotices,
  markChanges = false,
  foldAll = false,
  onReveal,
}: {
  readonly sections: readonly RecordFormSection[];
  readonly form: ReturnType<typeof useRecordFormValues>;
  /** Takes the reader to a field the summary of errors names; the form's own `reveal` when absent. */
  readonly onReveal?: (key: string) => void;
  /** Draws the sections without their card, for a surface that is already one: a dialog, a panel. */
  readonly flat?: boolean;
  /** The fields the server refused on the last submit. */
  readonly refusal?: SubmitRefusal;
  /** What each field says beside it for the values as they stand ({@link RecordFormProps.fieldNotices}). */
  readonly fieldNotices?: RecordFormProps["fieldNotices"];
  /** Marks each field that differs from the baseline ({@link RecordFormProps.markChanges}). */
  readonly markChanges?: boolean;
  /** Draws open-all and close-all buttons above the first foldable section ({@link RecordFormProps.foldAll}). */
  readonly foldAll?: boolean;
}) {
  const live = fieldNotices?.(form.values) ?? {};
  // The last open-all or close-all; each press moves `seq`, which every foldable section applies once.
  const [command, setCommand] = useState({ open: true, seq: 0 });
  const fieldLabels = new Map(sections.flatMap((section) => section.fields).map((field) => [field.key, field.label]));
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const fieldsByKey = new Map(sections.flatMap((section) => section.fields).map((field) => [field.key, field]));
  const shownErrors = form.errorsShown
    ? Object.fromEntries(
        form.missing.map((key) => {
          const field = fieldsByKey.get(key);
          const code = form.errors[key];
          return [key, form.liveErrors[key] ?? (field && code ? fieldErrorText(t, field, form.values, code) : t(`recordForm.errors.${code}`))];
        }),
      )
    : undefined;
  const sectionsDrawn = sections.filter((section) => section.fields.some((field) => fieldShown(field, form.values)));
  const firstFoldable = sectionsDrawn.find((section) => section.foldable)?.key;
  const refusedFields = refusal && !refusalStandsAlone(refusal) ? refusal.fields : undefined;
  // What the form's own check says and what the save was refused for are both the reader's to put right, so the summary names both.
  const errorsNow = (shownErrors && Object.keys(shownErrors).length > 0) || refusedFields ? { ...refusedFields, ...shownErrors } : undefined;
  // Where one field is all there is, its own message stands right there, and a summary over it would say it twice.
  const drawnKeys = sectionsDrawn.flatMap((section) => sectionFieldsDrawn(section, form.values).map((field) => field.key));
  // A server names what it refused in an order of its own; the summary leads through the form from its top, and names what the form does not draw last.
  const fieldErrors = errorsNow && Object.fromEntries([...new Set([...drawnKeys.filter((key) => key in errorsNow), ...Object.keys(errorsNow)])].map((key) => [key, errorsNow[key] ?? ""]));
  const saysItself = drawnKeys.length === 1 && Object.keys(fieldErrors ?? {}).every((key) => key === drawnKeys[0]);
  return (
    <RecordFormReports report={form.report}>
      <FormErrorSummary
        fieldErrors={saysItself ? undefined : fieldErrors}
        label={(key) => fieldLabels.get(key) ?? key}
        serverLabels={refusal?.labels}
        onSelect={onReveal ?? form.reveal}
        selectable={(key) => fieldLabels.has(key)}
      />
      {/* A section none of whose fields is drawn for the values as they stand is not drawn either. */}
      {sectionsDrawn.flatMap((section) => {
        const drawn = sectionFieldsDrawn(section, form.values);
        // Error over reserved over changed; a form that does not mark draws none of them.
        const markOf = (field: RecordFormField): RecordMarkTone | undefined => {
          if (!markChanges) return undefined;
          if (errorShownOn(form, refusal, field.key)) return "error";
          if (field.changeMark === "reserved") return "reserved";
          return form.changed.includes(field.key) ? "changed" : undefined;
        };
        const noticeOf = (field: RecordFormField): RecordFieldNotice | undefined => {
          const notice = live[field.key];
          if (!notice) return undefined;
          return typeof notice === "string" ? { text: notice } : notice.text ? notice : undefined;
        };
        const drawnField = (field: RecordFormField, extra?: { readonly controlId: string; readonly describedBy: string | undefined }, outOfSight = false) => (
          <RecordFieldView
            key={field.key}
            {...extra}
            outOfSight={outOfSight}
            field={noticeOf(field) ? { ...field, hint: noticeOf(field)?.tone === "warning" ? undefined : noticeOf(field)?.text } : field}
            warning={noticeOf(field)?.tone === "warning" ? noticeOf(field)?.text : undefined}
            liveError={form.liveErrors[field.key]}
            value={form.values[field.key]}
            onChange={(value) => form.set(field.key, value)}
            onFocusChange={(inside) => form.focus(inside ? field.key : undefined)}
            error={form.errorsShown || saidAtOnce(form.errors[field.key]) ? form.errors[field.key] : undefined}
            errorsShown={form.errorsShown}
            serverError={refusal?.fields[field.key]}
            values={form.values}
            refusedPaths={refusal?.paths}
            onUnitChange={field.kind === "number" && field.units ? (unit) => form.set(field.units!.key, unit) : undefined}
            mark={markOf(field)}
            tracksPrevious={markChanges && field.changeMark === undefined && field.kind === "number"}
            previous={markChanges && field.changeMark !== "reserved" && form.changed.includes(field.key) ? previousValueOf(field, form.baseline) : undefined}
          />
        );
        const rowInfo = (field: RecordFormField) => {
          const info = infoOf(field, form.values);
          return info ? <RecordFieldInfoButton label={field.label} info={info} alerted={errorShownOn(form, refusal, field.key)} /> : undefined;
        };
        // A choice that hides a field whose stored file was taken out keeps it mounted, out of sight: the way back stands in
        // the field alone, and the reader who chose and chose back had lost it.
        const kept = section.rows ? [] : section.fields.filter((field) => form.heldKeys.includes(field.key) && !drawn.includes(field));
        const fields = section.rows
          ? drawn.map((field) => (
              <RecordSettingRow key={field.key} field={field} nameExtra={rowInfo(field)} mark={markOf(field)}>
                {(ids) => drawnField({ ...field, labelHidden: true }, ids)}
              </RecordSettingRow>
            ))
          : [...drawn.map((field) => drawnField(field)), ...kept.map((field) => drawnField(field, undefined, true))];
        const badges = section.badges?.({ values: form.values, changed: form.changed, errors: erringKeys(sections, form, refusal) });
        if (section.foldable) {
          const alerted = drawn.some((field) => errorShownOn(form, refusal, field.key));
          const folding = (
            <RecordFoldSection key={section.key} sectionKey={section.key} title={section.title} description={section.description} columns={section.columns} rows={section.rows} alerted={alerted} attempts={form.attempts} badges={badges} badgesWhenOpen={section.badgesWhenOpen} command={command}>
              {section.rows ? <RecordSettingRows>{fields}</RecordSettingRows> : fields}
            </RecordFoldSection>
          );
          if (!foldAll || section.key !== firstFoldable) return [folding];
          // The row is a keyed sibling of the sections, so a change of which section is first leaves every section's own state alone.
          return [
            <Flex key="console-fold-all" {...partAttributes(formFoldAllStyle, {})}>
              {/* Icon-only verbs, the glyphs the framework's tree uses for the same two commands. */}
              <RecordVerbButton verb={{ label: t("recordForm.openAll"), icon: <ChevronsUpDownIcon aria-hidden />, iconOnly: true, onClick: () => setCommand((now) => ({ open: true, seq: now.seq + 1 })) }} />
              <RecordVerbButton verb={{ label: t("recordForm.closeAll"), icon: <ChevronsDownUpIcon aria-hidden />, iconOnly: true, onClick: () => setCommand((now) => ({ open: false, seq: now.seq + 1 })) }} />
            </Flex>,
            folding,
          ];
        }
        // A section that does not fold carries its badges and its action at the end of its title line.
        const trailing =
          (badges && badges.length > 0) || section.action ? (
            <>
              {badges && badges.length > 0 ? <RecordBadgeRow badges={badges} /> : null}
              {section.action ? <RecordVerbButton verb={section.action} /> : null}
            </>
          ) : undefined;
        return [
          <CrudForm.Section key={section.key} title={section.title} description={section.title ? section.description : undefined} trailing={trailing} variant={flat ? "flat" : undefined} layout={section.rows || section.columns !== 2 ? "single-column" : "two-column"}>
            {/* Without a title the section draws no head, so what it is for opens its fields. */}
            {section.description && !section.title ? <p {...slotAttributes(formSectionDescriptionStyle, {})}>{section.description}</p> : null}
            {section.rows ? <RecordSettingRows>{fields}</RecordSettingRows> : fields}
          </CrudForm.Section>,
        ];
      })}
    </RecordFormReports>
  );
}

/**
 * Takes the reports of the fields under it for one form. A form inside a field of another (a dialog a
 * part opens) starts its own: its fields report for themselves, to it.
 */
function RecordFormReports({ report, children }: { readonly report: RecordFormValues["report"]; readonly children: ReactNode }) {
  return (
    <RecordFormReportContext.Provider value={report}>
      <RecordFieldOwnerContext.Provider value={null}>{children}</RecordFieldOwnerContext.Provider>
    </RecordFormReportContext.Provider>
  );
}

/** One tab of a tabbed {@link RecordForm}: the sections that name its key stand on it. */
export interface RecordFormTab {
  readonly key: string;
  /** What the strip calls it. */
  readonly label: string;
}

/**
 * The tab a section stands on: the tab it names, or the first tab where it names none the form
 * declares.
 *
 * @param section the section
 * @param tabs the form's tabs
 */
export function sectionTab(section: RecordFormSection, tabs: readonly RecordFormTab[]): string {
  return section.tab !== undefined && tabs.some((tab) => tab.key === section.tab) ? section.tab : (tabs[0]?.key ?? "");
}

/**
 * The tab each field stands on, by its key: the tab of the first section that declares it.
 *
 * @param sections the form's sections
 * @param tabs the form's tabs
 */
export function fieldTabs(sections: readonly RecordFormSection[], tabs: readonly RecordFormTab[]): Readonly<Record<string, string>> {
  const tabOf: Record<string, string> = {};
  for (const section of sections) {
    for (const field of section.fields) tabOf[field.key] ??= sectionTab(section, tabs);
  }
  return tabOf;
}

/** Props for {@link RecordForm}. */
export interface RecordFormProps {
  /** What the form is, drawn as the heading of its header; with `titleHidden`, kept for assistive technology only. */
  readonly title: string;
  /**
   * Hides the title from sight where the page already shows the same words above the form (a
   * settings tab titled as its page). The title stays a visually hidden heading, so a screen reader
   * still meets it where the form starts. The header row is drawn only for what else it holds: the
   * required-fields line, a stepped form's step line, the close control. Left out, the title is the
   * header's visible heading.
   */
  readonly titleHidden?: boolean;
  readonly sections: readonly RecordFormSection[];
  readonly notices?: readonly RecordNotice[];
  readonly note?: string;
  /** The verb that finishes it, such as 「초대 보내기」. */
  readonly submitLabel: string;
  /** The word on the verb's button while a returned promise is pending; the default is the kit's own saving word. */
  readonly runningLabel?: string;
  /**
   * Sends the values. A returned promise that rejects is the server refusing them: the form says
   * so in a banner at its top and marks the fields the refusal names, instead of the rejection
   * escaping as an unhandled error while the form looks as if nothing happened.
   */
  readonly onSubmit?: (values: Readonly<Record<string, unknown>>) => void | Promise<unknown>;
  /**
   * A second way to finish the form, for one that ends in two ways (「저장만」 beside 「초청하고 상신」):
   * drawn plain, directly before the submit. It passes the checks the submit passes and is held when
   * the submit is, then calls its own `onSubmit` in the place of the form's; a rejection is told as the
   * submit's is. While either runs both are held, and the kit's saving word stands on this one when it
   * is the one pressed (`runningLabel` is the submit's). Enter stays the submit's. In a footer too
   * narrow for the group it goes into the 「⋯」 menu. A stepped form draws it on its review alone.
   */
  readonly submitAlso?: { readonly label: string; readonly onSubmit: (values: Readonly<Record<string, unknown>>) => void | Promise<unknown> };
  /**
   * Closes the form the reader opened (a new record, an edit). A form that takes it was opened, so
   * its first field takes the focus when it is first drawn, unless `openAt` names another; a form
   * that stands as a page's own body (a settings page) takes none and leaves the focus alone.
   */
  readonly onCancel?: () => void;
  /** The form's own actions, in the footer's leading group (a narrower alternative). */
  readonly actions?: readonly RecordVerb[];
  /** Delete, for a form that edits a record: the first of the footer's standard group. */
  readonly remove?: RecordVerb;
  /** What the form edits beyond its fields, drawn under them: a permission matrix, a list of rows. */
  readonly children?: ReactNode;
  /**
   * What the form says beside a field while it is being filled in, computed from the values as
   * they stand (a rank another record already holds). It takes the field's hint line while it has
   * something to say, so it sits where the reader is looking and leaves when the value changes.
   */
  readonly fieldNotices?: (values: Readonly<Record<string, unknown>>) => Readonly<Record<string, string | RecordFieldNotice | undefined>>;
  /**
   * The screen's own check of the values as they stand, a message per field key (a retention shorter
   * than the send log). A message is drawn on its field before any submit, as soon as the reader is
   * not typing in that field, and goes when the check stops saying it; the submit is held while one
   * stands, and the focus goes to the first field with one. A key no drawn field holds is ignored.
   * The required fields keep waiting for the first submit to be marked.
   */
  readonly fieldErrors?: (values: Readonly<Record<string, unknown>>) => Readonly<Record<string, string | undefined>>;
  /**
   * The screen's check of the whole save, run at each press to finish beside the form's own check (a
   * required field, a number out of its bounds, a file that was not uploaded): what either refuses is
   * marked at once, and nothing is sent while either does. Each problem names its field, or a cell of it
   * (`options[1].text`), as a {@link ClientRefusal} does, and goes once that value changes. A
   * {@link ClientRefusal} thrown by `onSubmit` is met only after the form's own check passes, so it is
   * for what a read made at the save finds. A stepped form runs this on its review.
   */
  readonly submitCheck?: (values: Readonly<Record<string, unknown>>) => ClientRefusal["errors"];
  /**
   * Draws an open-all and a close-all button above the foldable sections, as icon-only verbs (the
   * chevrons pointing apart and together) named by the kit's words, which their tooltips show.
   */
  readonly foldAll?: boolean;
  /**
   * What a change of one field writes into others: a code and a name that follow a number, a floor
   * dropped when its building changes. Called with the values as the change leaves them and the
   * key of the field that changed, it returns the fields to overwrite, or nothing. A field the
   * reader has written themselves is the screen's to leave alone: it sees every change by key, so
   * it knows which fields the reader has taken over. One change may reach it more than once, so it
   * records which key changed and never counts its calls.
   */
  readonly derive?: (values: Readonly<Record<string, unknown>>, changed: string) => Readonly<Record<string, unknown>> | undefined;
  /**
   * Tells the screen the values as they stand, once when the form opens and after every change:
   * what the screen asks the server about them (whether the picked course lets these people be
   * entered) and then says in `notices`, or declares in its fields. The form keeps the values; the
   * screen only reads them here, and writes into them through `derive`.
   */
  readonly onValuesChange?: (values: Readonly<Record<string, unknown>>) => void;
  /**
   * Values the screen writes into the form after something it had to read: the contact of a person
   * picked in a row, the draft of an earlier record the reader asked to load. `derive` cannot say
   * these, since it answers at once and from the values alone. The write is applied once each time
   * `key` changes, and `values` is handed the values as they stand at that moment, so a read that
   * took a while writes over what the reader has typed since only where the screen says so.
   * Returning nothing writes nothing. Left out, or with the key it had, the form is the reader's.
   */
  readonly written?: { readonly key: string; readonly values: (current: Readonly<Record<string, unknown>>) => Readonly<Record<string, unknown>> | undefined };
  /**
   * Draws each section as a step of its own: a strip of the steps above the one in hand, Back and
   * Next under it, and a final review of every answer before the submit goes out. The sections are
   * the steps, their titles are the strip's labels, and a field hidden by an earlier choice is
   * neither asked nor reviewed. Use it where a later step depends on an earlier choice, or where
   * what is sent cannot be taken back, never to cut a short form in pieces.
   */
  readonly steps?: RecordFormStepOptions;
  /**
   * Draws the sections on tabs, each on the tab its `tab` names: a strip of the tabs above the
   * sections of the one in hand, and one submit for all of them. A tab that holds a field showing an
   * error carries a warning mark, and a submit, a refusal or the error count opens the tab of the
   * first field it names, as `openAt` does. Use it where a long form edits parts the reader comes
   * back to one at a time (a course and its exam). Fewer than two tabs draw no strip. A stepped form
   * ignores it.
   */
  readonly tabs?: readonly RecordFormTab[];
  /**
   * The key of the field the form opens at, for a reader another screen sent here to change that
   * one field: the field is scrolled into view and takes the focus once, when it is first drawn,
   * however long the reads above it took. Left out, the form opens at its top. A stepped form
   * ignores it, since its fields are not all on the screen.
   */
  readonly openAt?: string;
  /**
   * Marks each field whose value, or unit, differs from the one the form opened with, its previous
   * amount beside the input. A field declares `changeMark: false` to stay out of the marks, or
   * `"reserved"` for a value set to change later. Left out, nothing is marked.
   */
  readonly markChanges?: boolean;
  /** `sticky` holds the footer at the bottom of the window while the form is longer than it, on a flowing page. Default `inline`. A stepped form ignores it. */
  readonly footer?: "inline" | "sticky";
  /**
   * `changed`: Save is held until a value changed and while an error of `fieldErrors` stands, and a
   * line beside it says which: 「입력 오류 2개」 as a button to the first, else 「변경 3개」.
   * Default `always`. A stepped form ignores it.
   */
  readonly submitWhen?: "always" | "changed";
  /** Holds Save for a reason the screen knows (a change already reserved); the reason is the line beside it. A stepped form ignores it. */
  readonly submitDisabled?: string;
}

/**
 * A record being made or changed, in the panel the record would open in: sections of declared
 * fields, the messages that explain them, and the finishing verbs. Required fields left empty are
 * marked when the reader tries to finish, and nothing is sent until they are filled.
 */
export function RecordForm({ title, titleHidden = false, sections, notices, note, submitLabel, runningLabel, onSubmit, submitAlso, onCancel, actions = [], remove, children, fieldNotices, derive, onValuesChange, written, steps, tabs, openAt, markChanges, fieldErrors, submitCheck, foldAll, footer = "inline", submitWhen = "always", submitDisabled }: RecordFormProps) {
  const { t: tUi } = useTranslation("simplix/ui");
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const form = useRecordFormValues(sections, derive, written, fieldErrors);
  const progress = requiredProgress(sections, form.values);
  const unanswered = missingRequired(sections, form.values);
  // The screen is told the values after the render that holds them, by whichever callback it passes now.
  const told = useRef(onValuesChange);
  told.current = onValuesChange;
  useEffect(() => {
    told.current?.(form.values);
  }, [form.values]);
  // What the last submit was refused for, without what the reader has changed since.
  const { refusal, start: startSubmit, refuse, clear: clearRefusal } = useSubmitRefusal(form.values);
  // Which of the form's two ways to finish is on its way, or neither.
  const [running, setRunning] = useState<{ readonly way: "submit" | "also"; readonly dialogs: number }>();
  const pending = running !== undefined;
  // A save that asks first (whom a revision reaches, whether to stop a type) waits on the reader: over an open question the
  // button read as if the record were being saved already, and the cancel of it as too late. It keeps its own word, held.
  const openDialogs = useOpenDialogCount();
  const saving = running && openDialogs <= running.dialogs ? running.way : undefined;
  // A field still at work on a value the save needs (a file being uploaded): the save waits for it.
  const uploading = form.uploading;
  // A stepped form draws one section at a time and a review after the last; the values live above the
  // steps, so going back finds every answer where it was left.
  const stepped = steps !== undefined;
  const [step, setStep] = useState(0);
  const reviewing = stepped && step >= sections.length;
  const active = stepped && !reviewing ? sections[step] : undefined;
  const activeKeys = (active ? sectionFieldsDrawn(active, form.values) : []).map((field) => field.key);
  // A stepped form shows one section at a time, so none of them folds.
  // The step says what it is for over its fields, so the section it draws does not say it again.
  const drawnSections = stepped ? (active ? [{ ...active, foldable: false, description: undefined }] : []) : sections;
  // The errors of the steps that are not on the screen are not the reader's to read yet.
  const drawnForm = stepped
    ? {
        ...form,
        errors: Object.fromEntries(Object.entries(form.errors).filter(([key]) => activeKeys.includes(key))),
        liveErrors: Object.fromEntries(Object.entries(form.liveErrors).filter(([key]) => activeKeys.includes(key))),
        alerts: form.alerts.filter((key) => activeKeys.includes(key)),
        missing: form.missing.filter((key) => activeKeys.includes(key)),
      }
    : form;
  const stepLabels = [...sections.map((section) => section.title ?? section.key), t("recordForm.stepReview")];
  // A tabbed form draws the sections of one tab at a time; the values live above the tabs, so a tab
  // left and opened again finds every answer where it was left.
  const tabbed = !stepped && tabs !== undefined && tabs.length > 1 ? tabs : undefined;
  const tabOfField = tabbed ? fieldTabs(sections, tabbed) : {};
  // A tab that is left takes its fields with it, and with them a file that is on its way or could not be
  // uploaded, which no value names yet: the tab of such a field stays mounted, out of sight.
  const keptTabs = new Set(form.unsettledKeys.map((key) => tabOfField[key]));
  const [openTab, setOpenTab] = useState(() => (tabbed ? ((openAt ? tabOfField[openAt] : undefined) ?? tabbed[0]!.key) : ""));
  const tabsRef = useRef<HTMLDivElement>(null);
  useSteadyDialogHeight(tabsRef, tabbed !== undefined);
  /** Opens the tab a field stands on, before the focus moves to it. */
  const toTabOf = (key: string | undefined) => {
    const tab = key === undefined ? undefined : tabOfField[key];
    if (tab !== undefined) setOpenTab(tab);
  };
  /** Takes the reader to a field: its tab opens, then the foldable section around it, and the focus moves. */
  const reveal = (key: string) => {
    toTabOf(key);
    form.reveal(key);
  };
  const goTo = (index: number) => {
    clearRefusal();
    setStep(Math.max(0, Math.min(sections.length, index)));
  };
  // After a step changes the new step starts at its top with its first field ready, as a new page would.
  const arrived = useRef(false);
  useEffect(() => {
    if (!stepped) return;
    if (!arrived.current) {
      arrived.current = true;
      return;
    }
    document.querySelector<HTMLElement>("[data-crud-slot=body]")?.scrollTo?.({ top: 0 });
    focusField(activeKeys[0]);
    // The strip is selectable, so the first field is a key of the step and not a closure of the render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, stepped]);
  // A reader sent here for one field starts at it. The move is made once, in the first render that
  // draws the field, so a field that waits for a read is still reached and a later render moves nothing.
  // A form the reader opened with no field named starts at its first field the same way: the panel
  // or dialog that holds it puts the focus on its first control as it opens, before the fields are
  // drawn, which left it on the dialog's width handle or on the opening button.
  const opened = useRef(false);
  const firstKey = (stepped ? activeKeys : sections.filter((section) => !tabbed || sectionTab(section, tabbed) === openTab).flatMap((section) => sectionFieldsDrawn(section, form.values).map((field) => field.key)))[0];
  useEffect(() => {
    if (opened.current) return;
    if (openAt && !stepped) {
      if (!document.querySelector(`[data-record-field="${CSS.escape(openAt)}"]`)) return;
      opened.current = true;
      focusField(openAt);
      return;
    }
    if (!onCancel || firstKey === undefined || !document.querySelector(`[data-record-field="${CSS.escape(firstKey)}"]`)) return;
    opened.current = true;
    focusFirstField(firstKey);
  });
  // Leaving with typed input asks first, whether by the cancel button or the panel's close, and
  // closing the tab warns too. A save in flight is not unsaved, so it never asks.
  const typed = valuesChanged(form.baseline, form.values);
  const { guardedNavigate, dialog } = useUnsavedChanges({ isDirty: typed && !pending });
  useUnsavedInput(typed);
  const leave = onCancel ? () => guardedNavigate(onCancel) : undefined;
  // A stepped form's footer is Back and Next: it holds none of the three.
  const holdsOnChange = !stepped && submitWhen === "changed";
  const reason = stepped ? undefined : submitDisabled;
  const erring = erringKeys(sections, form, refusal);
  const warned =
    (notices ?? []).some((notice) => notice.when !== false && (notice.tone === "warning" || notice.tone === "danger")) ||
    sections.some((section) => section.fields.some((field) => field.kind === "part" && fieldShown(field, form.values) && field.unsettled?.(form.values) === true));
  const held = pending || uploading || reason !== undefined || (holdsOnChange && (form.changed.length === 0 || form.alerts.length > 0));
  const statusShown = holdsOnChange || uploading || reason !== undefined;
  // The header holds the title, or with the title hidden only what stands beside it.
  const headed = !titleHidden || stepped || progress.total > 0;
  const fieldKeys = sections.flatMap((section) => section.fields.map((field) => field.key));
  const fieldLabels = fieldLabelsOf(sections);
  const owners = unitOwners(sections);
  const finish = (way: "submit" | "also") => {
    // The buttons are disabled meanwhile; the Enter key reaches here all the same.
    if (uploading || pending) return;
    if (stepped && !reviewing) {
      // Next: the step's own required fields first, then the screen's own check of the step.
      const own = form.missing.filter((key) => activeKeys.includes(key));
      if (own.length > 0) {
        form.showErrors(own);
        return;
      }
      try {
        steps.validateStep?.(activeKeys, form.values);
      } catch (error) {
        const refused = refusalOf(error, activeKeys, fieldLabels, owners, t);
        refuse(refused, form.values);
        const first = activeKeys.find((key) => refused.fields[key] !== undefined);
        if (first !== undefined) reveal(first);
        return;
      }
      goTo(step + 1);
      return;
    }
    const problems = submitCheck?.(form.values) ?? [];
    if (form.missing.length > 0 || problems.length > 0) {
      const refused = problems.length > 0 ? refusalOf(new ClientRefusal(problems), fieldKeys, fieldLabels, owners, t) : undefined;
      // The first field either check refuses, in drawing order, takes the reader.
      const first = fieldKeys.find((key) => form.missing.includes(key) || refused?.fields[key] !== undefined);
      if (stepped && first !== undefined) {
        // The review found a step still unanswered (a choice changed under a later field): back to it.
        goTo(Math.max(0, sections.findIndex((section) => section.fields.some((field) => field.key === first))));
      }
      if (refused) refuse(refused, form.values);
      const own = first !== undefined && form.missing.includes(first);
      toTabOf(first);
      if (form.missing.length > 0) form.showErrors(own ? undefined : []);
      if (!own && first !== undefined) form.reveal(first);
      return;
    }
    const refuseSent = startSubmit();
    form.attempt();
    const values = form.values;
    const sent = (way === "also" ? submitAlso?.onSubmit : onSubmit)?.(values);
    if (!sent || typeof (sent as Promise<unknown>).then !== "function") return;
    setRunning({ way, dialogs: openDialogs });
    (sent as Promise<unknown>)
      .catch((error: unknown) => {
        const refused = refusalOf(error, fieldKeys, fieldLabels, owners, t);
        refuseSent(error, refused, values);
        // The first refused field, in drawing order, takes the reader: it regularly stands below
        // the fold, on another tab or in a folded section, where its message would not be met. A
        // refusal that marks no field is read in its notice, which takes the focus itself.
        const first = fieldKeys.find((key) => refused.fields[key] !== undefined);
        if (first !== undefined) reveal(first);
      })
      .finally(() => setRunning(undefined));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    finish("submit");
  };
  // The form checks its own values and says why in the field and the summary, in the reader's
  // language; the browser's constraint bubble would stop the submit first, in its own.
  const formNode = (
    <CrudForm
      variant="panel"
      noValidate
      onSubmit={submit}
      onClose={leave}
      header={
        // How many required fields are answered, so a reader who sees the first few fields of a long
        // form knows how much is still below. A hidden title with nothing beside it leaves no header.
        headed ? (
          <Stack gap="none" minSize>
            <Heading level={4} as="h2" className={titleHidden ? "sr-only" : undefined}>{title}</Heading>
            {stepped ? (
              <Text as="span" size="caption" tone="muted" aria-live="polite" data-form-progress>
                {t("recordForm.stepProgress", { step: step + 1, total: sections.length + 1, label: stepLabels[step] })}
              </Text>
            ) : progress.total > 0 ? (
              // A badge under the title, since the title's right is where a record's own badges stand.
              // While fields are left it takes the reader to the first of them, on its tab.
              <span aria-live="polite" data-form-progress className="flex">
                {progress.filled < progress.total ? (
                  <button
                    type="button"
                    aria-label={t("recordForm.progress", { total: progress.total, filled: progress.filled })}
                    onClick={() => {
                      const key = firstMissingRequired(sections, form.values);
                      if (key !== undefined) reveal(key);
                    }}
                    {...slotAttributes(formProgressStyle, { done: false })}
                  >
                    {t("recordForm.progressBadge")} <strong>{progress.filled}</strong> / {progress.total}
                  </button>
                ) : erring.length > 0 ? (
                  // Every required field holds something, and something is still refused: 「필수 입력
                  // 완료」 in green over a field marked in red would say the form is ready.
                  <button type="button" onClick={() => reveal(erring[0]!)} {...slotAttributes(formProgressStyle, { done: false, alert: true })}>
                    {t("recordForm.progressFix", { count: erring.length })}
                  </button>
                ) : warned ? (
                  // The form says itself that something is still missing: a green 「필수 입력 완료」 over
                  // that warning read as its opposite, so the count stands and claims nothing.
                  <span {...slotAttributes(formProgressStyle, { done: false })}>
                    {t("recordForm.progressBadge")} <strong>{progress.filled}</strong> / {progress.total}
                  </span>
                ) : (
                  <span {...slotAttributes(formProgressStyle, { done: true })}>
                    <CheckIcon aria-hidden />
                    {t("recordForm.progressDone")}
                  </span>
                )}
              </span>
            ) : null}
          </Stack>
        ) : undefined
      }
      footer={
        <CrudForm.Actions>
          <ActionBar
            // The status line (errors, changes, why it is held) leads, as the caller's own node.
            leading={statusShown ? (
              <span aria-live="polite" {...slotAttributes(formStatusStyle, { alert: erring.length > 0 ? true : undefined })}>
                {erring.length > 0 ? (
                  <Button type="button" variant="link" size="link" onClick={() => reveal(erring[0]!)} {...partAttributes(formStatusCountStyle, {})}>
                    {t("recordForm.errorCount", { count: erring.length })}
                  </Button>
                ) : (
                  (reason ?? (uploading ? t("recordForm.uploadHold") : form.changed.length > 0 ? t("recordForm.changeCount", { count: form.changed.length }) : ""))
                )}
              </span>
            ) : undefined}
            // A step back and a step forward are no CRUD verbs: they lead, the way back first.
            actions={[
              ...(stepped && step > 0 ? [{ key: "back", label: t("recordForm.back"), onClick: () => goTo(step - 1), disabled: pending }] : []),
              ...(stepped && !reviewing
                ? [{ key: "next", label: t("recordForm.next"), tone: "emphasis" as const, type: "submit" as const, disabled: held, loading: saving !== undefined, loadingText: runningLabel ?? t("recordForm.saving") }]
                : actions.map(verbAsBarAction)),
            ]}
            remove={remove && (!stepped || reviewing) ? verbAsBarStandard(remove) : undefined}
            confirmAlso={
              submitAlso && (!stepped || reviewing)
                ? { label: submitAlso.label, onClick: () => finish("also"), disabled: held, loading: saving === "also", loadingText: t("recordForm.saving") }
                : undefined
            }
            confirm={
              !stepped || reviewing
                ? { label: submitLabel, type: "submit", disabled: held, loading: saving === "submit", loadingText: runningLabel ?? t("recordForm.saving") }
                : undefined
            }
            exit={onCancel ? { label: tUi("common.cancel"), onClick: leave } : undefined}
          />
        </CrudForm.Actions>
      }
    >
      {headed ? null : (
        <Heading level={4} as="h2" className="sr-only">
          {title}
        </Heading>
      )}
      {/* Notices come first: a reason the form cannot go through is read before any field is filled. */}
      {refusal && refusalStandsAlone(refusal) ? <RefusalNotice refusal={refusal} title={t(refusalTitleKey(refusal))} body={refusal.message} /> : null}
      <RecordNotices notices={notices} />
      {stepped ? (
        <div {...partAttributes(stepFlowStyle, {})}>
          <StepIndicator
            variant="cells"
            label={t("recordForm.steps")}
            steps={stepLabels.map((label) => ({ title: label }))}
            currentStep={step}
            onSelect={goTo}
            selectDisabled={pending}
          />
          {active?.description ? <Text tone="muted">{active.description}</Text> : null}
          {reviewing ? <RecordFormReview sections={sections} values={form.values} options={steps} /> : <RecordFormSections sections={drawnSections} form={drawnForm} refusal={refusal} fieldNotices={fieldNotices} markChanges={markChanges} foldAll={foldAll} />}
        </div>
      ) : tabbed ? (
        <Tabs ref={tabsRef} value={openTab} onValueChange={setOpenTab}>
          {/* The strip wraps onto a second line rather than hiding tabs behind a scroll arrow, as a record's does. */}
          <TabsList variant="underline" className="h-auto flex-wrap">
            {tabbed.map((tab) => {
              // One count per tab: the fields on it that are required and unanswered or show an
              // error, each field once.
              const count = new Set([...erring, ...unanswered].filter((key) => tabOfField[key] === tab.key)).size;
              return (
                <CountedTab
                  key={tab.key}
                  value={tab.key}
                  label={tab.label}
                  lacking={{ count, label: t("recordForm.tabLacking", { count }) }}
                />
              );
            })}
          </TabsList>
          {tabbed.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} padded forceMount={keptTabs.has(tab.key) || undefined} hidden={tab.key !== openTab}>
              <Stack gap="sm">
                <RecordFormSections sections={sections.filter((section) => sectionTab(section, tabbed) === tab.key)} form={form} onReveal={reveal} refusal={refusal} fieldNotices={fieldNotices} markChanges={markChanges} foldAll={foldAll} />
              </Stack>
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <RecordFormSections sections={sections} form={form} refusal={refusal} fieldNotices={fieldNotices} markChanges={markChanges} foldAll={foldAll} />
      )}
      {children}
      <RecordNote text={note} />
      <FormMore />
    </CrudForm>
  );
  return (
    <RecordFormReports report={form.report}>
      {/* The wrapper exists only when asked for, so the panel's height chain is untouched elsewhere. */}
      {footer === "sticky" && !stepped ? <div {...slotAttributes(formStickyStyle, {})}>{formNode}</div> : formNode}
      {dialog}
    </RecordFormReports>
  );
}

/**
 * Sticks to the foot of the scrolling body while fields remain below it, fading the last visible
 * field so the reader can tell the form goes on; at the end it is the room that keeps the last
 * field clear of the save bar. The fade is painted only while the body overflows below, since
 * with nothing under it a fade only shows its own colour against whatever surface the form is on.
 */
function FormMore() {
  const ref = useRef<HTMLDivElement | null>(null);
  useFocusedFieldInSight(ref);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const body = ref.current?.closest<HTMLElement>("[data-crud-slot=body]");
    if (!body) return;
    // One pixel of slack: fractional layout leaves scrollHeight a subpixel past the box.
    const measure = () => setOverflow(body.scrollTop + body.clientHeight < body.scrollHeight - 1);
    measure();
    body.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(body);
    if (body.firstElementChild) observer?.observe(body.firstElementChild);
    return () => {
      body.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, []);
  return <div ref={ref} aria-hidden data-form-more className="pointer-events-none sticky bottom-0 h-8 shrink-0" {...slotAttributes(formMoreStyle, { overflow })} />;
}

/** Props for {@link SettingsForm}. */
export interface SettingsFormProps {
  readonly sections: readonly RecordFormSection[];
  readonly notices?: readonly RecordNotice[];
  readonly note?: string;
  /**
   * Saves the settings; with it the form carries a cancel and a save once a value has changed. A promise
   * keeps the form dirty until it resolves, so a refused save leaves the edits in place to retry.
   */
  readonly onSave?: (values: Readonly<Record<string, unknown>>) => void | Promise<void>;
  /** Marks each field that differs from the values last saved ({@link RecordFormProps.markChanges}). */
  readonly markChanges?: boolean;
}

/**
 * An installation's settings on a page of their own: sections of declared fields with their units
 * and hints. Saved from the page header's action, so it draws no footer of its own.
 */
export function SettingsForm({ sections, notices, note, onSave, markChanges }: SettingsFormProps) {
  const { t: tUi } = useTranslation("simplix/ui");
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [saving, setSaving] = useState(false);
  const form = useRecordFormValues(sections);
  const saved = form.baseline;
  const changed = Object.keys(form.values).some((key) => JSON.stringify(form.values[key]) !== JSON.stringify(saved[key]));
  // Sections stand apart by the form's section gap, as they do in every other form.
  return (
    <Stack gap="md">
      <RecordNotices notices={notices} />
      <RecordFormSections sections={sections} form={form} markChanges={markChanges} />
      <RecordNote text={note} />
      {onSave ? (
        <Flex gap="xs" justify="end">
          <Button type="button" size="sm" variant="outline" disabled={!changed} onClick={() => Object.entries(saved).forEach(([key, value]) => form.set(key, value))}>
            {tUi("common.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            loading={saving}
            loadingText={t("recordForm.saving")}
            disabled={!changed || saving || form.uploading}
            onClick={() => {
              if (form.missing.length > 0) {
                form.showErrors();
                return;
              }
              const values = form.values;
              const result = onSave(values);
              if (!(result instanceof Promise)) {
                form.rebase(values);
                return;
              }
              setSaving(true);
              result.then(() => form.rebase(values), () => undefined).finally(() => setSaving(false));
            }}
          >
            {tUi("common.save")}
          </Button>
        </Flex>
      ) : null}
    </Stack>
  );
}
