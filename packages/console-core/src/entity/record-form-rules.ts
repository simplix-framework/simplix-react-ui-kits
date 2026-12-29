import type {
  CheckPairValue,
  ChoiceDetailValue,
  FieldEvidence,
  RangeValue,
  RecordFieldCondition,
  RecordFieldInfo,
  RecordFormField,
  RecordFormSection,
  RecordOption,
  SignatureValue,
  VerdictValue,
  RecordFieldUnit,
} from "./record-form-types";
import type { RecordFormFile } from "./record-form-file";
import { isPlace, type RecordPlace } from "./record-place";

/** Why a field refuses the value it holds. */
export type FieldErrorCode =
  /** A required field, or a required part of it, is empty. */
  | "required"
  /** A period ends before or when it starts. */
  | "rangeOrder"
  /** A verdict of 「not applicable」 gives no reason. */
  | "noteRequired"
  /** The 「other」 choice gives no detail. */
  | "detailRequired"
  /** A required evidence kind has nothing attached. */
  | "evidenceMissing"
  /** A row of a repeat field has a required sub-field left empty. */
  | "rowIncomplete"
  /** A `number` field that refuses an out-of-range value holds one outside its bounds. */
  | "outOfRange"
  /** A `number` field of whole numbers holds one with decimals. */
  | "notWhole";

function blank(value: unknown): boolean {
  return value === null || value === undefined || (typeof value === "string" && value.trim() === "") || (Array.isArray(value) && value.length === 0);
}

/**
 * The value a field starts with: its declared value, or the empty value of its kind.
 *
 * @param field - The declared field.
 * @returns The initial form value.
 */
export function initialFieldValue(field: RecordFormField): unknown {
  switch (field.kind) {
    case "multi":
    case "referenceMulti":
    case "treeMulti":
      return field.value ?? [];
    case "attachment":
      return field.value ?? [];
    case "switch":
    case "tick":
      return field.value ?? false;
    case "number":
    case "check":
    case "time":
      return field.value ?? null;
    case "range":
    case "i18nText":
      return field.value ?? {};
    case "row":
      return field.value ?? {};
    case "signature":
      return field.signer ?? null;
    case "checkPair":
      return { performed: field.performed ?? null, verified: field.verified ?? null } satisfies CheckPairValue;
    case "verdict":
      return { value: field.value ?? null, note: field.note ?? "" } satisfies VerdictValue;
    case "choiceWithDetail":
      return field.value ?? ({ choice: null, detail: "" } satisfies ChoiceDetailValue);
    case "part":
      return field.value ?? null;
    case "file":
      return { fileId: field.value ?? "" } satisfies RecordFormFile;
    case "repeat": {
      if (field.rows) return field.rows.map((row) => ({ ...row }));
      return Array.from({ length: Math.max(0, field.initialRows) }, () => emptyRow(field.columns));
    }
    default:
      return field.value ?? "";
  }
}

/**
 * One fresh row of a repeat field: every column at its initial value.
 *
 * @param columns - The repeat field's sub-fields.
 * @returns A row keyed by column key.
 */
export function emptyRow(columns: readonly RecordFormField[]): Record<string, unknown> {
  return Object.fromEntries(columns.map((column) => [column.key, initialFieldValue(column)]));
}

/**
 * Whether a range ends after it starts. Both ends are ISO strings of one granularity, so they
 * compare as text; a half-filled range is not out of order.
 *
 * @param range - The period.
 * @returns true when both ends are set and `from` is not before `to`.
 */
export function isRangeOutOfOrder(range: RangeValue | null | undefined): boolean {
  if (!range?.from || !range.to) return false;
  return Date.parse(range.from) >= Date.parse(range.to);
}

/**
 * What is wrong with one field's value, or null when nothing is.
 *
 * <p>Some checks hold whether or not the field is required: a period in the wrong order, a
 * 「not applicable」 without a reason, an 「other」 without a detail, and a row with a required
 * sub-field left empty are wrong even in an optional field once the reader has started on it.
 *
 * @param field - The declared field.
 * @param value - The value the form holds for it.
 * @returns The error code, or null.
 */
export function validateField(field: RecordFormField, value: unknown): FieldErrorCode | null {
  const required = Boolean(field.required);
  switch (field.kind) {
    // An unticked box is an answer, so neither control can be left empty.
    case "switch":
    case "tick":
      return null;
    case "check":
      return required && (value === null || value === undefined) ? "required" : null;
    case "file":
      return required && blank((value as RecordFormFile | undefined)?.fileId) ? "required" : null;
    case "place":
      // Zero and zero is how a record without a place stores its coordinates.
      return required && !isPlace(value as RecordPlace | null | undefined) ? "required" : null;
    case "range": {
      const range = (value ?? {}) as RangeValue;
      if (required && (blank(range.from) || blank(range.to))) return "required";
      return isRangeOutOfOrder(range) ? "rangeOrder" : null;
    }
    case "attachment": {
      const items = ((value ?? []) as readonly FieldEvidence[]).filter((item) => item.state !== "missing" && item.state !== "failed");
      if (!required) return null;
      if (field.evidenceKinds.length === 0) return items.length === 0 ? "required" : null;
      return field.evidenceKinds.every((kind) => items.some((item) => item.evidenceKind === kind)) ? null : "evidenceMissing";
    }
    case "signature": {
      const signature = value as SignatureValue | null | undefined;
      return required && !signature?.dataUrl && !signature?.at ? "required" : null;
    }
    case "checkPair": {
      const pair = (value ?? {}) as CheckPairValue;
      if (!required || field.editable === "none") return null;
      return pair[field.editable] === null || pair[field.editable] === undefined ? "required" : null;
    }
    case "verdict": {
      const verdict = (value ?? {}) as VerdictValue;
      if (verdict.value === "NOT_APPLICABLE" && blank(verdict.note)) return "noteRequired";
      return required && !verdict.value ? "required" : null;
    }
    case "choiceWithDetail": {
      const choice = (value ?? {}) as ChoiceDetailValue;
      if (choice.choice === field.otherValue && blank(choice.detail)) return "detailRequired";
      return required && blank(choice.choice) ? "required" : null;
    }
    case "i18nText":
      // A multilingual text is filled once any language carries words, or the one it is asked for in.
      return required && !Object.entries((value ?? {}) as Readonly<Record<string, string>>).some(([language, entry]) => (field.requiredLanguage === undefined || language === field.requiredLanguage) && typeof entry === "string" && entry.trim() !== "") ? "required" : null;
    case "otp":
      // A partial code is as unusable as none, so a required code asks for every digit.
      return required && String(value ?? "").length !== field.length ? "required" : null;
    case "part":
      // What is inside a part is its body's to judge; the form asks only that a required one holds something.
      return required && (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) ? "required" : null;
    case "repeat": {
      const rows = (value ?? []) as readonly Record<string, unknown>[];
      if (required && rows.length === 0) return "required";
      // A cell its row does not draw is not asked for.
      return rows.some((row) => field.columns.some((column) => fieldShown(column, row) && (validateField(column, row[column.key]) !== null || numberRefusal(column, row[column.key], row) !== null))) ? "rowIncomplete" : null;
    }
    default:
      return required && blank(value) ? "required" : null;
  }
}

/**
 * Every field of a form that refuses its value, keyed by field key, in drawing order.
 *
 * @param sections - The form's sections.
 * @param values - The values the form holds.
 * @returns The refused fields with their error codes.
 */
export function formFieldErrors(sections: readonly RecordFormSection[], values: Readonly<Record<string, unknown>>): Readonly<Record<string, FieldErrorCode>> {
  const errors: Record<string, FieldErrorCode> = {};
  for (const section of sections)
    for (const field of section.fields) {
      if (!fieldShown(field, values)) continue;
      const code = validateField(field, values[field.key]) ?? numberRefusal(field, values[field.key], values);
      if (code) errors[field.key] = code;
    }
  return errors;
}

/**
 * Whether a form's progress counts a field: one that is required and drawn, or a list that may stay
 * empty and holds a row with a required cell, which the save asks for all the same. A switch and a
 * tick always hold a value, so neither is counted.
 */
function asksAnswer(field: RecordFormField, values: Readonly<Record<string, unknown>>): boolean {
  if (field.kind === "switch" || field.kind === "tick" || !fieldShown(field, values)) return false;
  if (field.required) return true;
  if (field.kind !== "repeat") return false;
  const rows = (values[field.key] ?? []) as readonly Record<string, unknown>[];
  return rows.some((row) => field.columns.some((column) => column.required && fieldShown(column, row)));
}

/**
 * How many of the required fields hold an answer, for the count at the head of a form.
 *
 * <p>A switch or a tick is always answered, so neither is counted. A disabled field is counted like
 * any other: it carries the required mark and is validated before sending, so the count states the
 * same set the marks do (a locked field holding its value counts as filled).
 */
export function requiredProgress(sections: readonly RecordFormSection[], values: Readonly<Record<string, unknown>>): { readonly total: number; readonly filled: number } {
  let total = 0;
  let filled = 0;
  for (const section of sections)
    for (const field of section.fields) {
      if (!asksAnswer(field, values)) continue;
      total += 1;
      if (validateField(field, values[field.key]) === null) filled += 1;
    }
  return { total, filled };
}

/**
 * The required fields that are drawn and still not answered, in the order the sections declare
 * them: what a tabbed form counts on each tab. A switch and a tick always hold a value, so neither
 * is counted, as {@link requiredProgress} counts none.
 *
 * @param sections the form's sections
 * @param values the values the form holds
 */
export function missingRequired(sections: readonly RecordFormSection[], values: Readonly<Record<string, unknown>>): string[] {
  const missing: string[] = [];
  for (const section of sections)
    for (const field of section.fields) {
      if (!asksAnswer(field, values)) continue;
      if (validateField(field, values[field.key]) !== null) missing.push(field.key);
    }
  return missing;
}

/**
 * The first required field, in the order the sections declare them, that is drawn and still not
 * answered: where the form's progress badge takes the reader. A switch and a tick always hold a
 * value, so neither is counted, as {@link requiredProgress} counts none.
 *
 * @param sections the form's sections
 * @param values the values the form holds
 */
export function firstMissingRequired(sections: readonly RecordFormSection[], values: Readonly<Record<string, unknown>>): string | undefined {
  for (const section of sections)
    for (const field of section.fields) {
      if (!asksAnswer(field, values)) continue;
      if (validateField(field, values[field.key]) !== null) return field.key;
    }
  return undefined;
}

/**
 * The fields of a section that are drawn for the values the form holds, in the order they are
 * drawn: the section's own order where it declares one ({@link RecordFormSection.order}), the
 * declared order otherwise. A field the section's order leaves out follows the named ones.
 *
 * @param section the section
 * @param values the values the form holds
 */
export function sectionFieldsDrawn(section: Pick<RecordFormSection, "fields" | "order">, values: Readonly<Record<string, unknown>>): RecordFormField[] {
  const shown = section.fields.filter((field) => fieldShown(field, values));
  if (!section.order) return shown;
  const place = new Map(section.order(values).map((key, index) => [key, index]));
  const named = shown.filter((field) => place.has(field.key)).sort((one, other) => (place.get(one.key) ?? 0) - (place.get(other.key) ?? 0));
  return [...named, ...shown.filter((field) => !place.has(field.key))];
}

/**
 * Whether a field is drawn for the values the form holds: always, unless it names another field
 * whose value must be one of a list ({@link FieldCommon.shownWhen}).
 */
export function fieldShown(field: Pick<RecordFormField, "shownWhen">, values: Readonly<Record<string, unknown>>): boolean {
  if (!field.shownWhen) return true;
  const conditions: readonly RecordFieldCondition[] = Array.isArray(field.shownWhen) ? field.shownWhen : [field.shownWhen as RecordFieldCondition];
  return conditions.every((condition) => {
    const value = values[condition.field];
    if ("filled" in condition) return blank(value) !== condition.filled;
    return (Array.isArray(value) ? value : [value]).some((one) => (typeof one === "string" || typeof one === "boolean") && condition.is.includes(one));
  });
}

/** The reason a field is disabled, when it was given as a string. */
export function disabledReason(disabled: boolean | string | undefined): string | undefined {
  return typeof disabled === "string" && disabled !== "" ? disabled : undefined;
}

/**
 * The sentence drawn under a field: why it is locked, when it was disabled with a reason, then what
 * else it says (its hint, or the chosen option's meaning). A reader facing a locked field reads what
 * would unlock it without having to find a tooltip on a control that takes no pointer.
 *
 * @param disabled the field's `disabled`
 * @param own what the field says under itself otherwise
 */
export function fieldDescription(disabled: boolean | string | undefined, own: string | undefined): string | undefined {
  const said = [disabledReason(disabled), own].filter((part): part is string => part !== undefined && part !== "");
  return said.length > 0 ? sentencesTogether(said) : undefined;
}

/** What a sentence of Japanese or Chinese ends in. */
const FULL_WIDTH_END = /[。！？]$/u;

/** Sentences as one text: a blank between two of them, and none after one that ends in a full-width mark, which holds its own room. */
export function sentencesTogether(said: readonly string[]): string {
  return said.reduce((text, one) => (text === "" ? one : `${text}${FULL_WIDTH_END.test(text) ? "" : " "}${one}`), "");
}

/** The field's own description followed by the reasons its disabled options give, once each. */
export function cardsDescription(own: string | undefined, options: readonly RecordOption[]): string | undefined {
  const reasons = options.map((option) => disabledReason(option.disabled));
  const said = [own, ...reasons].filter((part, at, all): part is string => part !== undefined && part !== "" && all.indexOf(part) === at);
  return said.length > 0 ? sentencesTogether(said) : undefined;
}

/**
 * The rows of a repeat field with one of them moved a place up or down. A move past either end
 * leaves the rows as they are.
 *
 * @param rows the rows as they stand
 * @param index the row to move
 * @param by `-1` for a place up, `1` for a place down
 */
export function movedRow<Row>(rows: readonly Row[], index: number, by: -1 | 1): Row[] {
  const target = index + by;
  if (index < 0 || index >= rows.length || target < 0 || target >= rows.length) return [...rows];
  const next = [...rows];
  const [row] = next.splice(index, 1);
  next.splice(target, 0, row as Row);
  return next;
}

/** Whether a row still holds what a fresh one does, so nothing the reader entered is in it. */
export function isBlankRow(row: Readonly<Record<string, unknown>>, columns: readonly RecordFormField[]): boolean {
  const fresh = emptyRow(columns);
  return columns.every((column) => JSON.stringify(row[column.key] ?? "") === JSON.stringify(fresh[column.key] ?? ""));
}

/**
 * The rows of a list of single values after several lines were pasted into one of them: one row per
 * line from there on. The row pasted into is taken when it is blank and kept ahead of the lines when
 * it holds a value, and blank rows under it are used up. The rows already filled in all stay, and
 * the lines past `maxRows` are left out and counted.
 *
 * @param rows the rows as they stand
 * @param index the row the lines were pasted into
 * @param column the list's one column
 * @param lines the pasted lines, none of them blank
 * @param maxRows the most rows the list takes
 * @returns the rows, the index of the last pasted one and how many lines were left out
 */
export function pastedRows(
  rows: readonly Record<string, unknown>[],
  index: number,
  column: RecordFormField,
  lines: readonly string[],
  maxRows?: number,
): { readonly rows: Record<string, unknown>[]; readonly last: number; readonly left: number } {
  const filled = (row: Record<string, unknown>) => !isBlankRow(row, [column]);
  const before = [...rows.slice(0, index), ...rows.slice(index, index + 1).filter(filled)];
  const after = rows.slice(index + 1).filter(filled);
  const room = maxRows === undefined ? lines.length : Math.max(0, maxRows - before.length - after.length);
  const made = lines.slice(0, room).map((line) => ({ ...emptyRow([column]), [column.key]: line }));
  return { rows: [...before, ...made, ...after], last: before.length + made.length - 1, left: lines.length - made.length };
}

/** The suggestions a text field offers: each once, in the order given, none of them blank. */
export function offeredSuggestions(suggestions: readonly string[] | undefined): string[] {
  return [...new Set((suggestions ?? []).map((one) => one.trim()).filter((one) => one !== ""))];
}

/**
 * What a refusal says about one part of a form and about anything inside it: the messages whose
 * path is the part's key or starts under it (`exam`, `exam.sections[0].name`, `exam[2]`), by path.
 *
 * @param key the part's field key
 * @param paths the server's message for each field path it named
 */
export function partRefusals(key: string, paths: Readonly<Record<string, string>> | undefined): Readonly<Record<string, string>> {
  return Object.fromEntries(Object.entries(paths ?? {}).filter(([path]) => path === key || path.startsWith(`${key}.`) || path.startsWith(`${key}[`)));
}

/**
 * The word a unit is written by beside an amount, empty where the field has none.
 *
 * @param unit the field's unit, or the label of the one chosen
 * @param amount the amount it stands beside, `null` for an empty box
 */
export function unitWord(unit: RecordFieldUnit | undefined, amount: number | null): string {
  return typeof unit === "function" ? unit(amount) : (unit ?? "");
}

/**
 * The bounds and unit an amount is held to: those of the unit chosen in the form when the
 * field offers `units`, else the field's own.
 *
 * @param field the number field
 * @param values the form's values, which hold the chosen unit under `units.key`
 */
export function numberBounds(
  field: Extract<RecordFormField, { kind: "number" }>,
  values: Readonly<Record<string, unknown>>,
): { readonly min?: number; readonly max?: number; readonly unit?: RecordFieldUnit } {
  if (!field.units) return { min: field.min, max: field.max, unit: field.unit };
  const chosen = field.units.options.find((option) => option.value === values[field.units!.key]);
  return chosen ? { min: chosen.min, max: chosen.max, unit: chosen.label } : { min: field.min, max: field.max, unit: field.unit };
}

/**
 * Whether a number field refuses a value outside its bounds, keeping what was typed: every number
 * field with a bound does, unless it asks for `clamp`. The bounds are those of the chosen unit when
 * it offers units.
 *
 * @param field the field
 * @param values the form's values, which hold a chosen unit
 */
export function refusesRange(field: RecordFormField, values: Readonly<Record<string, unknown>>): boolean {
  if (field.kind !== "number" || field.outOfRange === "clamp") return false;
  const { min, max } = numberBounds(field, values);
  return min !== undefined || max !== undefined;
}

/**
 * Why a number field refuses the value it holds: one outside the bounds it refuses by, or one with
 * decimals where the field takes whole numbers. An empty box is left to `required`, and a field the
 * reader cannot change is not refused for a value they did not type.
 *
 * @param field the field
 * @param value the value it holds
 * @param values the values beside it (the form's, or a repeat row's), which hold a chosen unit
 */
export function numberRefusal(field: RecordFormField, value: unknown, values: Readonly<Record<string, unknown>>): "outOfRange" | "notWhole" | null {
  if (field.kind !== "number" || field.disabled || typeof value !== "number" || Number.isNaN(value)) return null;
  const { min, max } = numberBounds(field, values);
  if (refusesRange(field, values) && ((min !== undefined && value < min) || (max !== undefined && value > max))) return "outOfRange";
  return field.decimals || Number.isInteger(value) ? null : "notWhole";
}

/** Whether a refusal is said as the value is typed, before any save: a number says what it takes at once, where an empty required field waits for the save. */
export function saidAtOnce(code: FieldErrorCode | undefined): boolean {
  return code === "outOfRange" || code === "notWhole";
}

/** What a field explains of itself for the values as they stand; a function `info` reads them. An info with neither a text nor a check says nothing, so it is none. */
export function infoOf(field: RecordFormField, values: Readonly<Record<string, unknown>>): RecordFieldInfo | undefined {
  const info = typeof field.info === "function" ? field.info(values) : field.info;
  return info && (info.text || (info.checks && info.checks.length > 0)) ? info : undefined;
}
