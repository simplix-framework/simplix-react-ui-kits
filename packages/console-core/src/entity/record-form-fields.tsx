import { useContext, useEffect, useId, useRef, useState, type ClipboardEvent, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { useI18nEditLanguage, useTranslation, type TranslateFunction } from "@simplix-react/i18n/react";
import { Button, FieldWrapper, Flex, FormFields, Grid, Stack, Text, TreeMultiSelectField, TreeSelectField, type LanguageSelectorPlacement } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import { RecordFieldInfoButton } from "./record-field-info";
import { languageName } from "./record-contract-values";
import { chipFieldStyle, choiceFieldStyle, fullRowFieldStyle, repeatRowStyle, tickFieldStyle } from "./record-form.style";
import { RecordFieldOwnerContext } from "./record-form-busy";
import { RecordPreviousValue } from "./record-form-changes";
import { recordFieldMarkStyle } from "./record-form-changes.style";
import { ChoiceCardsField } from "./record-form-field-choice-cards";
import { cardsDescription, emptyRow, fieldDescription, type FieldErrorCode, fieldShown, infoOf, isBlankRow, movedRow, numberBounds, numberRefusal, offeredSuggestions, partRefusals, pastedRows, refusesRange, sentencesTogether, unitWord, validateField } from "./record-form-rules";
import type {
  CheckPairValue,
  ChoiceDetailValue,
  FieldEvidence,
  RangeValue,
  RecordFormField,
  RecordMarkTone,
  RecordRowColumn,
  SignatureValue,
  VerdictChoice,
  VerdictValue,
} from "./record-form-types";
import { writeOffer } from "./record-form-types";
import {
  AttachmentField,
  CheckPairField,
  ChoiceDetailField,
  type Common,
  type FieldOf,
  MonthField,
  OtpField,
  RangeField,
  ReferenceField,
  ReferenceMultiField,
  RowCells,
  SignatureField,
  VerdictField,
} from "./record-form-field-parts";
import { EmailField } from "./record-form-field-email";
import { FileField } from "./record-form-field-file";
import type { RecordFormFile } from "./record-form-file";
import { ImageField } from "./record-form-field-image";
import { UnitNumberField } from "./record-form-field-units";
import { SealedFileField } from "./record-form-field-sealed-file";
import { choicePrompt, encodeInstant, formatLocalDate, pad, parseLocalDate, parseTime, zoneClockDate } from "./record-form-field-values";
import type { RecordPlace } from "./record-place";
import { treeNodeOf, type RecordTreeChoice } from "./record-tree-choice";

/** How a tree field reads the icon, folder, choosable and disabled data of its `RecordTreeChoice` nodes. */
const treeChoiceRules = {
  getIcon: (node: RecordTreeChoice) => node.icon,
  isBranch: (node: RecordTreeChoice) => node.branch ?? (node.children?.length ?? 0) > 0,
  isSelectable: (node: RecordTreeChoice) => node.selectable !== false,
  // A shut node with a reason says why in its tooltip; one shut without a reason has none.
  getDisabledReason: (node: RecordTreeChoice) => (typeof node.disabled === "string" ? node.disabled : node.disabled ? "" : undefined),
};

/** Whether a focus event is a move into the field or out of it, not between two of its controls. */
const movedAcross = (event: FocusEvent<HTMLElement>): boolean => !(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget));

/** Props for {@link RecordFieldView}. */
export interface RecordFieldViewProps {
  readonly field: RecordFormField;
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  /** What is wrong with the value, once the form shows its errors. */
  readonly error?: FieldErrorCode;
  /** What the screen's own check says about the value as it stands; it is drawn before any submit and wins over the code's text. */
  readonly liveError?: string;
  /** A warning line the form draws in place of the field's hint. */
  readonly warning?: string;
  /** Whether the form shows its errors, which a repeat field passes on to its rows. */
  readonly errorsShown?: boolean;
  /** What the server said about the value when it refused the last submit, in the reader's language. */
  readonly serverError?: string;
  /** The values of the form the field stands in, which a `part` hands its body. */
  readonly values?: Readonly<Record<string, unknown>>;
  /** What the server said about each field path it named when it refused the last submit, which a `part` reads its own from. */
  readonly refusedPaths?: Readonly<Record<string, string>>;
  /** Told when the focus comes into the field and when it leaves it; a move between two controls of the field tells nothing. */
  readonly onFocusChange?: (inside: boolean) => void;
  /** Writes the unit a `units` number field's reader chose; without it the field is drawn as a plain number. */
  readonly onUnitChange?: (unit: string) => void;
  /** The id the input takes, so a visible name drawn elsewhere (a settings row) can point at it. */
  readonly controlId?: string;
  /** The ids of what describes the input, space separated (`aria-describedby`). */
  readonly describedBy?: string;
  /** The state the field is marked with (`markChanges`); an unmarked field carries no mark part. */
  readonly mark?: RecordMarkTone;
  /** The amount a `number` field held when the form opened, drawn beside the input while the field stands changed. */
  readonly previous?: { readonly amount: number | null; readonly unit: string };
  /**
   * The field may show a {@link previous} value (`markChanges`), so a `number` field draws the box
   * that holds it from the start: the input keeps its place, and its focus, when the value appears.
   */
  readonly tracksPrevious?: boolean;
  /** The field stays mounted and is drawn to nobody: what it holds beside its value would go with it. */
  readonly outOfSight?: boolean;
}

/**
 * Draws one {@link RecordFormField} against its value, in every surface that renders field kinds:
 * a record form, a settings form, an action dialog, and the rows of a repeat field.
 *
 * <p>A field disabled with a reason draws that reason under itself, in the field's own description.
 */
export function RecordFieldView({ onFocusChange, outOfSight, ...props }: RecordFieldViewProps) {
  const owner = useContext(RecordFieldOwnerContext) ?? props.field.key;
  return (
    <Stack
      gap="none"
      data-record-field={props.field.key}
      hidden={outOfSight || undefined}
      onFocus={onFocusChange ? (event) => movedAcross(event) && onFocusChange(true) : undefined}
      onBlur={onFocusChange ? (event) => movedAcross(event) && onFocusChange(false) : undefined}
      {...(props.field.kind === "radio" && props.field.cards ? partAttributes(choiceFieldStyle, {}) : props.field.fullRow ? partAttributes(fullRowFieldStyle, {}) : props.mark ? partAttributes(recordFieldMarkStyle, { mark: props.mark }) : {})}>
      <RecordFieldOwnerContext.Provider value={owner}>
        <FieldBody {...props} />
      </RecordFieldOwnerContext.Provider>
    </Stack>
  );
}

/**
 * The sentence a field's error code says. A value outside the bounds names them, both where the
 * field has both and the one it has otherwise, with the unit where there is one.
 *
 * @param t the form's translate function
 * @param field the field
 * @param values the form's values, which hold a chosen unit
 * @param code the field's error code
 */
export function fieldErrorText(t: TranslateFunction, field: RecordFormField, values: Readonly<Record<string, unknown>> | undefined, code: FieldErrorCode): string {
  if (code === "outOfRange" && field.kind === "number") {
    const { min, max, unit } = numberBounds(field, values ?? {});
    const sentence = min !== undefined && max !== undefined ? "outOfRange" : min !== undefined ? "belowMin" : "aboveMax";
    // The amount the sentence sets its unit beside, by which a language with a singular picks its form.
    const count = max ?? min ?? 0;
    const word = unitWord(unit, count);
    return word ? t(`recordForm.errors.${sentence}`, { min: min ?? "", max: max ?? "", unit: word, count }) : t(`recordForm.errors.${sentence}Plain`, { min: min ?? "", max: max ?? "" });
  }
  if (code === "required" && field.requiredText) return field.requiredText;
  return t(`recordForm.errors.${code}`);
}

/**
 * What the values a list no longer holds are drawn by. A value that left the list while the form stood open is somebody
 * else's delete meanwhile: it keeps the name it was drawn by, marked as not on the list, and stays the reader's to take
 * out. One no name was ever drawn for has none (`undefined`).
 *
 * @param values the values the field holds
 * @param nameOf the name the list gives a value now, if it holds it
 */
function useGoneNames(values: readonly string[], nameOf: (value: string) => string | undefined): { readonly value: string; readonly label: string | undefined }[] {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const drawn = useRef(new Map<string, string>());
  const gone: { value: string; label: string | undefined }[] = [];
  for (const value of values) {
    const name = nameOf(value);
    const was = drawn.current.get(value);
    if (name !== undefined) drawn.current.set(value, name);
    else gone.push({ value, label: was === undefined ? undefined : t("recordForm.treeMissing", { name: was }) });
  }
  return gone;
}

/**
 * Several choices from a list. A choice that left the list stood in the value with no chip to take it out by, and a
 * save that was refused for it was refused for ever.
 */
function MultiField({ field, common, value, onChange, placeholder }: { readonly field: Extract<RecordFormField, { kind: "multi" }>; readonly common: object; readonly value: readonly string[]; readonly onChange: (value: unknown) => void; readonly placeholder: string | undefined }) {
  const gone = useGoneNames(value, (one) => field.options.find((option) => option.value === one)?.label);
  // One the list never held is the field's own to tell: it knows why it leaves a value out.
  const named = gone.flatMap(({ value: key, label }) => (label === undefined ? [] : [{ value: key, label }]));
  return (
    <div {...slotAttributes(chipFieldStyle, {})}>
      <FormFields.MultiSelectField {...(common as { label: string })} value={[...value]} onChange={onChange} options={[...field.options, ...named]} placeholder={placeholder} />
    </div>
  );
}

/** The nodes of a hierarchy, and after them those of its values that it no longer holds. One taken out is offered no more. */
function useNodesWithGone(field: Extract<RecordFormField, { kind: "tree" | "treeMulti" }>, values: readonly string[]): RecordTreeChoice[] {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  // A floor whose building is gone from its name could be any building's, so it keeps what it was called once chosen.
  const gone = useGoneNames(values, (value) => {
    const node = treeNodeOf(field.nodes, value);
    return field.kind === "treeMulti" ? node?.chosenLabel ?? node?.label : node?.label;
  });
  // Before the tree was read nothing is known to be gone: the framework's field says that it waits, or that it failed.
  if (field.loading || field.unread) return [...field.nodes];
  return [...field.nodes, ...gone.map(({ value, label }) => ({ value, label: label ?? t("recordForm.treeMissingUnnamed"), disabled: field.kind === "tree" }))];
}

/** One node of a hierarchy. */
function TreeField({ field, common, value, onChange }: { readonly field: Extract<RecordFormField, { kind: "tree" }>; readonly common: object; readonly value: string; readonly onChange: (value: unknown) => void }) {
  const nodes = useNodesWithGone(field, value ? [value] : []);
  return (
    <TreeSelectField<RecordTreeChoice>
      {...(common as { label: string })}
      value={value || null}
      onChange={(next) => onChange(next ?? "")}
      treeData={nodes}
      isLoading={field.loading}
      unread={field.unread}
      onRetry={field.onRetry}
      emptyMessage={field.emptyText}
      config={{ idField: "value", childrenField: "children" }}
      getDisplayName={(one) => one.label}
      disabledItemId={field.disabledValue}
      // With no prompt of its own the closed tree asks as the form's reference fields do: the framework's prompt.
      placeholder={field.placeholder}
      {...treeChoiceRules}
    />
  );
}

/** Several nodes of a hierarchy, each a chip. */
function TreeMultiField({ field, common, value, onChange }: { readonly field: Extract<RecordFormField, { kind: "treeMulti" }>; readonly common: object; readonly value: readonly string[]; readonly onChange: (value: unknown) => void }) {
  const nodes = useNodesWithGone(field, value);
  return (
    <div {...slotAttributes(chipFieldStyle, {})}>
      <TreeMultiSelectField<RecordTreeChoice>
        {...(common as { label: string })}
        value={[...value]}
        onChange={onChange}
        treeData={nodes}
        isLoading={field.loading}
        unread={field.unread}
        onRetry={field.onRetry}
        emptyMessage={field.emptyText}
        config={{ idField: "value", childrenField: "children" }}
        getDisplayName={(node) => node.label}
        getChipLabel={(node, count) => (count === undefined ? node.chosenLabel ?? node.label : `${node.chosenLabel ?? node.label} ${count}${field.countUnit ?? ""}`)}
        revealId={field.reveal}
        placeholder={field.placeholder}
        selectionMode={field.cascade ? "leaf-cascade" : "node"}
        maxCount={field.limit}
        {...treeChoiceRules}
      />
    </div>
  );
}

function FieldBody({ field, value, onChange, error, liveError, warning, errorsShown, serverError, values, refusedPaths, onUnitChange, controlId, describedBy, previous, tracksPrevious }: RecordFieldViewProps) {
  const { t, locale } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const previousId = useId();
  // A number says its own limit wherever it is drawn (a form, a repeat row, a sheet cell), so a value it refuses is never left without a word.
  const code = error ?? numberRefusal(field, value, values ?? {}) ?? undefined;
  const message = liveError ?? (code ? fieldErrorText(t, field, values, code) : serverError);
  const disabled = Boolean(field.disabled);
  // The framework spreads `inputProps` after its own attributes, so a key it does not set is left out, not undefined.
  const described = [describedBy, previous ? previousId : undefined].filter(Boolean).join(" ");
  const bound = { ...(controlId ? { id: controlId } : {}), ...(described ? { "aria-describedby": described } : {}) };
  // A hint the error repeats word for word is not said a second time over it.
  const common = { label: field.label, description: fieldDescription(field.disabled, field.hint === message ? undefined : field.hint), required: field.required, disabled, error: message, ...((warning ?? languageLeft(field, value)) ? { warning: warning ?? languageLeft(field, value) } : {}), ...(field.labelHidden ? { layout: "hidden" as const } : {}) };
  // The kinds the kit wraps itself take the info button on their label line; a hidden label line draws none.
  const info = field.labelHidden ? undefined : infoOf(field, values ?? {});
  const labelled = info ? { ...common, labelExtra: <RecordFieldInfoButton label={field.label} info={info} alerted={Boolean(message)} /> } : common;
  switch (field.kind) {
    case "number": {
      if (field.units && onUnitChange) return <UnitNumberField field={{ ...field, units: field.units }} common={labelled} value={(value as number | null) ?? null} unit={String(values?.[field.units.key] ?? field.units.value)} onChange={onChange} onUnitChange={onUnitChange} controlId={controlId} describedBy={describedBy} previous={previous} />;
      // A box that refuses a value outside its bounds keeps what was typed (`keep`): the framework's input then holds only its spinner to the bounds, and the limit is said by `message` above, in the kit's words and with the unit.
      // A box the reader cannot change takes no typing and is not refused, so it is not asked to keep anything.
      const refuse = !disabled && refusesRange(field, values ?? {});
      // The framework's wrapper puts the input in a row of its own only while it is given a prefix: a
      // field that may show its previous value always gives one, so the input never changes parent.
      return <FormFields.NumberField {...common} value={(value as number | null) ?? null} onChange={onChange} suffix={unitWord(field.unit, (value as number | null) ?? null) || undefined} min={field.min} max={field.max} outOfRange={refuse ? "keep" : "clamp"} placeholder={field.placeholder} prefixControl={tracksPrevious || previous ? <RecordPreviousValue id={previousId} previous={previous} /> : undefined} inputProps={controlId || described ? bound : undefined} />;
    }
    case "select": {
      // The chosen option's meaning reads under the field; before a choice the field's own hint does.
      const chosen = field.options.find((option) => option.value === value)?.description;
      // A closed option says why beside its name, where the reader looks for it: under the field nothing would tell which one it is of.
      const options = field.options.map(({ value: optionValue, label, disabled }) => ({ value: optionValue, label, disabled: Boolean(disabled), ...(typeof disabled === "string" ? { tag: disabled } : {}) }));
      return <FormFields.SelectField {...common} description={fieldDescription(field.disabled, chosen ?? field.hint)} value={value as string} onChange={onChange} options={options} clearable={field.clearable} clearLabel={field.clearLabel} placeholder={field.placeholder ?? choicePrompt(t, field.options, locale)} />;
    }
    case "radio":
      if (field.cards) return <ChoiceCardsField field={field} common={labelled} value={(value as string) ?? ""} onChange={onChange} />;
      return <FormFields.RadioGroupField {...common} description={cardsDescription(common.description, field.options)} direction="row" value={(value as string) ?? ""} onChange={onChange} options={field.options.map(({ value: key, label, description, disabled }) => ({ value: key, label, description, disabled: Boolean(disabled) }))} />;
    case "multi":
      return <MultiField field={field} common={common} value={(value as string[]) ?? []} onChange={onChange} placeholder={field.placeholder ?? choicePrompt(t, field.options, locale)} />;
    case "tree":
      return <TreeField field={field} common={common} value={(value as string) || ""} onChange={onChange} />;
    case "treeMulti":
      return <TreeMultiField field={field} common={common} value={(value as string[]) ?? []} onChange={onChange} />;
    case "date":
      return <FormFields.DateField {...common} value={(value as string) || null} onChange={(next) => onChange(formatLocalDate(next ?? undefined) ?? "")} minDate={parseLocalDate(field.min)} maxDate={parseLocalDate(field.max)} dayState={field.dayState} placeholder={field.placeholder} />;
    case "switch":
      return <FormFields.SwitchField {...common} value={Boolean(value)} onChange={onChange} />;
    case "i18nText":
      return <I18nTextBody common={common} multiline={field.multiline === true} placement={field.languageSelectorPlacement} refused={message === serverError ? refusedLanguages(field.key, refusedPaths) : code === "required" && field.requiredLanguage !== undefined ? { [field.requiredLanguage]: message ?? "" } : {}} value={(value ?? {}) as Readonly<Record<string, string>>} onChange={onChange} />;
    case "textarea":
      return <FormFields.TextareaField {...common} value={(value as string) ?? ""} onChange={onChange} placeholder={field.placeholder} />;
    case "icon":
      return <FormFields.IconField {...common} value={(value as string) ?? ""} onChange={onChange} triggerPlaceholder={field.placeholder} />;
    case "richText":
      return <FormFields.PlateEditorField {...common} value={(value as string) ?? ""} onChange={onChange} variant={field.tools ?? "basic"} defaultHeight={field.height ?? 240} placeholder={field.placeholder} />;
    case "datetime":
      return <FormFields.DateTimeField {...common} value={(value as string) || null} onChange={(next) => onChange(encodeInstant(next))} displayZone={field.zone} minDate={zoneClockDate(field.min, field.zone)} maxDate={zoneClockDate(field.max, field.zone)} dayState={field.dayState} placeholder={field.placeholder} />;
    case "time": {
      // A clearable time always gives the framework's wrapper its trailing control, which draws the
      // button only while there is a time: the picker keeps its place when the first value appears.
      const clear = field.clearable ? (
        <>
          {value ? (
            <Button type="button" size="icon-sm" variant="ghost" aria-label={t("recordForm.clear", { label: field.label })} disabled={disabled} onClick={() => onChange(null)}>
              <XIcon />
            </Button>
          ) : null}
        </>
      ) : undefined;
      return <FormFields.TimeField {...common} value={parseTime(value as string | null)} onChange={(next) => onChange(`${pad(next.hours)}:${pad(next.minutes)}`)} suffixControl={clear} />;
    }
    case "otp":
      return <OtpField field={field} common={{ ...common, error: field.invalid ?? common.error }} value={(value as string) ?? ""} onChange={onChange} />;
    case "month":
      return <MonthField common={common} value={(value as string) ?? ""} onChange={onChange} placeholder={field.placeholder} />;
    case "range":
      return <RangeField field={field} common={common} value={(value ?? {}) as RangeValue} onChange={onChange} />;
    case "row":
      // Wrapped like every other kind, so a reason the field is locked (and its hint and error) is drawn under it.
      return (
        <FieldWrapper {...labelled}>
          <RowCells columns={field.columns} value={(value ?? {}) as Readonly<Record<string, string>>} disabled={disabled} label={field.label} onChange={onChange} />
        </FieldWrapper>
      );
    case "tick":
      // The box stands right after its label, and its description runs under the row from the
      // label's edge: the framework's default puts the description in the box's column alone, and
      // a switch's row would put the box at the far end of a wide form.
      return (
        <div {...slotAttributes(tickFieldStyle, {})}>
          <FormFields.CheckboxField layout="trailing" {...common} value={value === true} onChange={(next) => onChange(next)} />
        </div>
      );
    case "check":
      return (
        <FormFields.RadioGroupField
          {...common}
          direction="row"
          value={value === true ? "yes" : value === false ? "no" : ""}
          onChange={(next) => onChange(next === "yes")}
          options={[
            { value: "yes", label: t("recordForm.yes") },
            { value: "no", label: t("recordForm.no") },
          ]}
        />
      );
    case "reference":
      return <ReferenceField field={field} common={common} value={(value as string) ?? ""} onChange={onChange} />;
    case "referenceMulti":
      return <ReferenceMultiField field={field} common={common} value={(value as readonly string[]) ?? []} onChange={onChange} />;
    case "attachment":
      return <AttachmentField field={field} common={common} value={(value as readonly FieldEvidence[]) ?? []} onChange={onChange} />;
    case "file":
      return <FileField field={field} common={common} value={(value as RecordFormFile | undefined) ?? { fileId: "" }} onChange={onChange} />;
    case "image":
      return <ImageField field={field} common={common} value={(value as string) ?? ""} onChange={onChange} />;
    case "sealedFile":
      return <SealedFileField field={field} common={common} value={(value as string) ?? ""} onChange={onChange} />;
    case "signature":
      return <SignatureField field={field} common={common} value={value as SignatureValue | null} onChange={onChange} />;
    case "checkPair":
      return <CheckPairField field={field} common={common} value={(value ?? { performed: null, verified: null }) as CheckPairValue} onChange={onChange} />;
    case "verdict":
      return <VerdictField field={field} common={common} error={error} value={(value ?? { value: null }) as VerdictValue} onChange={onChange} />;
    case "choiceWithDetail":
      return <ChoiceDetailField field={field} common={common} error={error} value={(value ?? { choice: null }) as ChoiceDetailValue} onChange={onChange} />;
    case "repeat":
      return <RepeatField field={field} common={common} checked={Boolean(error)} errorsShown={Boolean(errorsShown)} refused={partRefusals(field.key, refusedPaths)} value={(value as readonly Record<string, unknown>[]) ?? []} onChange={onChange} />;
    case "part": {
      // What a refusal says of something inside the part is the body's to draw where it belongs, so
      // the field itself says only what was said of the part as a whole: by the form's own check or
      // the screen's (`fieldErrors`), and otherwise by the server.
      const said = error || liveError ? message : refusedPaths?.[field.key];
      return <FieldWrapper {...labelled} error={said}>{field.render({ value, onChange, values: values ?? {}, refused: partRefusals(field.key, refusedPaths), errorsShown: Boolean(errorsShown), message: said, disabled })}</FieldWrapper>;
    }
    case "place": {
      const place = (value ?? { latitude: 0, longitude: 0 }) as RecordPlace;
      return <FormFields.LocationPickerField {...common} latitude={place.latitude} longitude={place.longitude} onLocationChange={(latitude, longitude) => onChange({ latitude, longitude })} />;
    }
    case "country":
      return <FormFields.CountryField {...common} value={(value as string) ?? ""} onChange={onChange} locatable={field.locatable} />;
    case "phone":
      return <FormFields.PhoneField {...common} value={(value as string) ?? ""} onChange={onChange} defaultCountry={field.defaultCountry} placeholder={field.placeholder} />;
    case "password": {
      const offer = field.offer;
      const autoComplete = field.autoComplete ?? "new-password";
      if (!offer) return <FormFields.PasswordField {...common} value={(value as string) ?? ""} onChange={onChange} placeholder={field.placeholder} inputProps={{ autoComplete }} />;
      return (
        <FormFields.TextField
          {...common}
          type="password"
          value={(value as string) ?? ""}
          onChange={onChange}
          placeholder={field.placeholder}
          inputProps={{ autoComplete }}
          suffixControl={
            <Button type="button" size="sm" variant="outline" disabled={Boolean(field.disabled)} onClick={() => writeOffer(offer, onChange)}>
              {offer.label}
            </Button>
          }
        />
      );
    }
    default: {
      const offer = "offer" in field ? field.offer : undefined;
      const suggestions = "suggestions" in field ? offeredSuggestions(field.suggestions) : [];
      if (suggestions.length > 0) return <SuggestedTextField common={labelled} email={field.kind === "email"} value={(value as string) ?? ""} onChange={onChange} placeholder={field.placeholder} suggestions={suggestions} bound={bound} />;
      const TextBox = field.kind === "email" ? EmailField : FormFields.TextField;
      return (
        <TextBox
          {...labelled}
          value={(value as string) ?? ""}
          onChange={onChange}
          placeholder={field.placeholder}
          inputProps={controlId || describedBy ? bound : undefined}
          suffixControl={
            offer ? (
              <Button type="button" size="sm" variant="outline" disabled={Boolean(field.disabled)} onClick={() => writeOffer(offer, onChange)}>
                {offer.label}
              </Button>
            ) : undefined
          }
        />
      );
    }
  }
}

/**
 * A text the reader types freely, with the values already in use offered under the input. The list
 * is the browser's own: it narrows as the reader types and the arrow keys reach it.
 */
function SuggestedTextField({ common, email, value, onChange, placeholder, suggestions, bound }: { readonly bound: { readonly id?: string; readonly "aria-describedby"?: string }; readonly common: Common; readonly email: boolean; readonly value: string; readonly onChange: (value: unknown) => void; readonly placeholder?: string; readonly suggestions: readonly string[] }) {
  const listId = useId();
  const TextBox = email ? EmailField : FormFields.TextField;
  return (
    <>
      <TextBox {...common} value={value} onChange={onChange} placeholder={placeholder} inputProps={{ ...(bound.id || bound["aria-describedby"] ? bound : {}), list: listId, autoComplete: "off" }} />
      <datalist id={listId}>
        {suggestions.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>
    </>
  );
}

/** What a text says while it is written in other languages than the one it is asked for in, which its own box does not show. */
function languageLeft(field: RecordFormField, value: unknown): string | undefined {
  if (field.kind !== "i18nText" || !field.required || field.requiredLanguage === undefined || validateField(field, value) === null) return undefined;
  return Object.values((value ?? {}) as Readonly<Record<string, string>>).some((text) => text?.trim()) ? field.requiredText : undefined;
}

/** What a refusal says of single languages of a multilingual text (`nameI18n.ko`), by the language's code. */
function refusedLanguages(key: string, paths: Readonly<Record<string, string>> | undefined): Readonly<Record<string, string>> {
  return Object.fromEntries(Object.entries(partRefusals(key, paths)).flatMap(([path, said]) => (path.startsWith(`${key}.`) ? [[path.slice(key.length + 1), said]] : [])));
}

/**
 * A multilingual text, one language at a time, on the language the reader picked last. A refusal that
 * names a language, the form's own of the language it asks for included, opens the field on it, once: from then on the reader's own choice stands, and a
 * message of a language that is not on screen says which one it is of.
 */
function I18nTextBody({ common, multiline, placement, refused, value, onChange }: { readonly common: Common; readonly multiline: boolean; readonly placement?: LanguageSelectorPlacement; readonly refused: Readonly<Record<string, string>>; readonly value: Readonly<Record<string, string>>; readonly onChange: (value: unknown) => void }) {
  const { locale } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const language = useI18nEditLanguage();
  const { selectedLanguage, onLanguageChange } = language;
  const named = language.languages.map((one) => one.code).filter((code) => refused[code] !== undefined);
  const told = useRef<readonly string[]>([]);
  const namedKey = named.join(" ");
  useEffect(() => {
    const now = namedKey ? namedKey.split(" ") : [];
    // Only a refusal that was not there before moves the reader: one that goes as its text is corrected moves nobody.
    const fresh = now.filter((code) => !told.current.includes(code));
    told.current = now;
    if (fresh[0] !== undefined && !now.includes(selectedLanguage)) onLanguageChange(fresh[0]);
  }, [namedKey, selectedLanguage, onLanguageChange]);
  const Field = multiline ? FormFields.I18nTextareaField : FormFields.I18nTextField;
  const elsewhere = named.find((code) => code !== selectedLanguage);
  const said = refused[selectedLanguage] ?? (elsewhere === undefined ? common.error : `${languageName(elsewhere, locale)}: ${refused[elsewhere]}`);
  return (
    <Field
      {...common}
      error={said}
      value={{ ...value }}
      onChange={onChange}
      languages={language.languages}
      selectedLanguage={language.selectedLanguage}
      onLanguageChange={language.onLanguageChange}
      languageSelectorPlacement={placement}
    />
  );
}

/** Whether the caret stands in a plain line of text of a list, where Enter and a paste are the list's. */
function plainLine(target: EventTarget): target is HTMLInputElement {
  return target instanceof HTMLInputElement && ["text", "email", "tel", "number", "url", "search", ""].includes(target.type) && !target.hasAttribute("list") && target.getAttribute("role") !== "combobox";
}

/**
 * Rows the reader adds, each of the field's columns.
 *
 * <p>A list of single values (one column) is entered in one go: its name is drawn over the first
 * row alone, Enter goes to the next row and adds one under the last, and several lines pasted at
 * once take a row each. Enter in a row of several cells keeps its own meaning, since such a row is a
 * small form. In both an added row takes the caret.
 */
function RepeatField({ field, common, checked, errorsShown, refused, value, onChange }: { readonly field: FieldOf<"repeat">; readonly common: Common; /** The error is the form's own check of the list, not a refusal said of it. */ readonly checked: boolean; readonly errorsShown: boolean; /** What the server said of the list and of its cells, by the path it named (`cards[1].label`). */ readonly refused: Readonly<Record<string, string>>; readonly value: readonly Record<string, unknown>[]; readonly onChange: (value: unknown) => void }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const setCell = (index: number, key: string, cell: unknown) => onChange(value.map((row, i) => (i === index ? { ...row, [key]: cell } : row)));
  // What the server said of the list: of the list itself, or of something inside it that no cell
  // on screen stands for (a column the row does not draw, a row that is not there, a deeper path).
  // A message that lands on a drawn cell is said there and not repeated here.
  const drawnCells = new Set(value.flatMap((row, index) => field.columns.filter((column) => fieldShown(column, row)).map((column) => `${field.key}[${index}].${column.key}`)));
  const strays = [...new Set(Object.entries(refused).filter(([path]) => path !== field.key && !drawnCells.has(path)).map(([, message]) => message))];
  const saidOfList = refused[field.key] ?? (strays.length > 0 ? sentencesTogether(strays) : undefined);
  const serverSaid = Object.keys(refused).length > 0;
  const single = field.columns.length === 1 ? field.columns[0] : undefined;
  const full = field.maxRows !== undefined && value.length >= field.maxRows;
  const host = useRef<HTMLDivElement>(null);
  // Where the focus goes once the change it follows is drawn: a row's first control, or, after a
  // removal, the remove button that stands in its place, since the pressed one is gone.
  const next = useRef<{ readonly row: number; readonly remove?: boolean } | undefined>(undefined);
  const [left, setLeft] = useState(0);
  const focusNext = () => {
    const to = next.current;
    next.current = undefined;
    if (!to) return;
    const row = host.current?.querySelector(`[data-repeat-row="${to.row}"]`);
    const target = to.remove ? (row?.querySelector<HTMLElement>("[data-repeat-remove]") ?? host.current?.querySelector<HTMLElement>("[data-repeat-add]")) : row?.querySelector<HTMLElement>("input:not([type='hidden']), textarea, select, [role='combobox'], button");
    target?.focus();
  };
  useEffect(focusNext, [value]);
  const change = (rows: readonly Record<string, unknown>[], to?: { readonly row: number; readonly remove?: boolean }) => {
    setLeft(0);
    next.current = to;
    onChange(rows);
  };
  const add = () => change([...value, emptyRow(field.columns)], { row: value.length });
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    if (!single || event.key !== "Enter" || event.nativeEvent.isComposing || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || !plainLine(event.target)) return;
    // The form is not sent from inside a list: Enter goes on in it, and does nothing at its end.
    event.preventDefault();
    if (index < value.length - 1) {
      next.current = { row: index + 1 };
      focusNext();
    } else if (!full && !isBlankRow(value[index] ?? {}, field.columns)) add();
  };
  const onPaste = (event: ClipboardEvent, index: number) => {
    if (!single || !plainLine(event.target) || event.target.type === "number") return;
    const lines = event.clipboardData.getData("text").split(/\r\n|\r|\n/).map((line) => line.trim()).filter((line) => line !== "");
    if (lines.length < 2) return;
    event.preventDefault();
    const pasted = pastedRows(value, index, single, lines, field.maxRows);
    change(pasted.rows, { row: Math.max(0, pasted.last) });
    setLeft(pasted.left);
  };
  const rows: ReactNode[] = value.map((row, index) => (
    // Rows have no identity of their own until saved; the position is what the reader sees.
    // oxlint-disable-next-line no-array-index-key
    // A ruled row, not a card: the form section is already the frame, and a box per row is a box in a box.
    // Its fields carry the same names in every row, so the row is a group that says which one it is.
    <div key={index} data-repeat-row={index} role="group" aria-label={field.rowName ? t("recordForm.namedRow", { name: field.rowName, row: index + 1 }) : t("recordForm.row", { row: index + 1 })} onKeyDown={(event) => onKeyDown(event, index)} onPaste={(event) => onPaste(event, index)} {...partAttributes(repeatRowStyle, {})}>
      <Flex gap="sm" align="start">
        {/* The grid sits in a container-query wrapper, which takes no width of its own in this flex
            line: the stack takes the row's spare width and the wrapper fills it. */}
        <Stack gap="none" className="min-w-0 flex-1">
        <Grid columns={Math.min(field.columns.length, 3) as 1 | 2 | 3} gap="sm">
          {field.columns.filter((column) => fieldShown(column, row)).map((column) => (
            <RecordFieldView
              key={column.key}
              field={{
                ...column,
                ...(column.disabled === undefined && common.disabled ? { disabled: true } : {}),
                // A list of single values names them once, over the first; the others say theirs to a screen reader alone.
                ...(single && index > 0 ? { label: t("recordForm.rowLabel", { label: column.label, row: index + 1 }), labelHidden: true, hint: undefined } : {}),
              }}
              value={row[column.key]}
              onChange={(cell) => setCell(index, column.key, cell)}
              error={errorsShown ? (validateField(column, row[column.key]) ?? undefined) : undefined}
              errorsShown={errorsShown}
              serverError={refused[`${field.key}[${index}].${column.key}`]}
            />
          ))}
        </Grid>
        </Stack>
        {field.ordered ? (
          <>
            <Button type="button" size="icon-sm" variant="ghost" disabled={Boolean(common.disabled) || index === 0} aria-label={field.rowName ? t("recordForm.moveNamedRowUp", { name: field.rowName, row: index + 1 }) : t("recordForm.moveRowUp", { row: index + 1 })} onClick={() => change(movedRow(value, index, -1))}>
              <ArrowUpIcon />
            </Button>
            <Button type="button" size="icon-sm" variant="ghost" disabled={Boolean(common.disabled) || index === value.length - 1} aria-label={field.rowName ? t("recordForm.moveNamedRowDown", { name: field.rowName, row: index + 1 }) : t("recordForm.moveRowDown", { row: index + 1 })} onClick={() => change(movedRow(value, index, 1))}>
              <ArrowDownIcon />
            </Button>
          </>
        ) : null}
        <Button type="button" size="icon-sm" variant="ghost" disabled={common.disabled} aria-label={field.rowName ? t("recordForm.removeNamedRow", { name: field.rowName, row: index + 1 }) : t("recordForm.removeRow", { row: index + 1 })} data-repeat-remove="" onClick={() => change(value.filter((_, i) => i !== index), { row: Math.min(index, value.length - 2), remove: true })}>
          <Trash2Icon />
        </Button>
      </Flex>
    </div>
  ));
  return (
    // The form's own check of the list is about its being empty, and each row says what it lacks.
    // A refusal said of the list as a whole (the rows together are not accepted) stands whatever it holds.
    // A refusal said of a cell is drawn on its row; the list says what the server said of the list
    // or of a part of it no cell stands for.
    <FieldWrapper {...common} error={checked && value.length > 0 ? undefined : serverSaid && !checked ? saidOfList : common.error}>
      <Stack gap="sm" ref={host}>
        {rows}
        <Flex>
          <Button type="button" size="sm" variant="outline" disabled={Boolean(common.disabled) || full} data-repeat-add="" onClick={add}>
            <PlusIcon />
            {field.rowName ? t("recordForm.addNamedRow", { name: field.rowName }) : t("recordForm.addRow")}
          </Button>
        </Flex>
        <Text as="p" size="caption" tone="muted" role="status" className="empty:hidden">
          {left > 0 && field.maxRows !== undefined ? t("recordForm.rowsLeftOut", { max: field.maxRows, count: left }) : null}
        </Text>
      </Stack>
    </FieldWrapper>
  );
}

export * from "./record-form-field-parts";
