import type { ReactNode } from "react";
import type { CalendarDayState, EntitySearch, LanguageSelectorPlacement, OptionsUnread } from "@simplix-react/ui";

import type { EvidenceItem } from "../attachment";
import type { RecordVerb } from "./record-blocks";
import type { RecordFileRule, RecordFileSource } from "./record-form-file";
import type { RecordPlace } from "./record-place";
import type { RecordTreeChoice } from "./record-tree-choice";
import type { RecordBadge } from "./record-value";

/** A choice a select or a multi-select offers. */
export interface RecordOption {
  readonly value: string;
  readonly label: string;
  /** What choosing it means (the value it puts in force); a select draws the chosen one's under the field. */
  readonly description?: string;
  /**
   * A choice that cannot be made now; a string says why. Drawn by `radio`, which says it under the field, and by
   * `select`, which says it beside the option's name: a few words there (「배출기 없음」), never a sentence.
   */
  readonly disabled?: boolean | string;
  /** A badge beside the label (기본값). Drawn by `radio` with `cards` only. */
  readonly badge?: RecordBadge;
}

/** A unit a `units` number field offers; `min` and `max` bound the amount while it is the chosen one. */
export interface RecordUnitOption extends RecordOption {
  readonly min?: number;
  readonly max?: number;
}

/** A unit the reader selects beside a number: its form key, the unit the form opens on and the units on offer. */
export interface RecordFieldUnits {
  /** The form value the chosen unit is kept under, beside the amount's own. */
  readonly key: string;
  /** The `value` of the option the form opens on. */
  readonly value: string;
  readonly options: readonly RecordUnitOption[];
}

/**
 * The unit a number is written with. A language whose unit words follow the number (1 day, 2 days) is given a function,
 * which is asked for the word of each amount the form writes: the one in the box, the one it held before and a limit.
 * An empty box asks with `null`.
 */
export type RecordFieldUnit = string | ((amount: number | null) => string);

/** What every field kind carries besides its value. */
export interface FieldCommon {
  readonly key: string;
  readonly label: string;
  /** What to know before filling it in, under the field. */
  readonly hint?: string;
  readonly required?: boolean;
  /**
   * What a required field says once a save was pressed with nothing in it, in place of the kit's own word: a rule over
   * more than one field (a record that names a company or a visitor) is one thing left to do, told on the first of them.
   */
  readonly requiredText?: string;
  readonly placeholder?: string;
  /**
   * Whether the field takes input. A string both disables it and says why, shown as the field's
   * tooltip, so a reader facing a locked field learns what would unlock it.
   */
  readonly disabled?: boolean | string;
  /**
   * The label is named for assistive technology only, where a heading right above already says it
   * (a 「건의사항」 box under the 「건의사항」 section).
   */
  readonly labelHidden?: boolean;
  /**
   * Draws the field, and asks for it, only while another field of the same form holds one of these
   * values (「적용 제외 사유」 while 「판정」 is 「허가 제외」). Hidden, it is neither validated nor counted.
   * Several conditions all have to hold (a pass mark while the exam is on and scored), a switch is
   * named by `true` or `false`, and `filled` asks only whether the other field holds a value (what
   * follows the last attempt while a number of attempts is set).
   */
  readonly shownWhen?: RecordFieldCondition | readonly RecordFieldCondition[];
  /** What the field says of itself in a settings row (`RecordFormSection.rows`); ignored elsewhere. */
  readonly row?: RecordFieldRow;
  /**
   * Takes the whole row of the grid it stands in, whatever its columns: a value that can run long
   * (an email, a phone with its country) beside neighbours that keep their columns.
   */
  readonly fullRow?: boolean;
  /**
   * A short explanation behind a button beside the field's name; a function reads the values as
   * they stand. It is drawn in a settings row and on the label line of the `units` number, the
   * `cards` radio, `text` and `email`, `row` and `part` kinds, and ignored on a kind the framework draws, which takes
   * no control on its label line. On a disabled field drawn outside a settings row the button is
   * disabled with the field, because the framework's field wrapper is a disabled fieldset; in a
   * settings row it sits beside the name and stays usable. An info with neither text nor checks
   * draws no button.
   */
  readonly info?: RecordFieldInfo | ((values: Readonly<Record<string, unknown>>) => RecordFieldInfo);
  /**
   * With `markChanges`, `false` leaves the field out of the change marks and counts: a value that
   * only follows others (a template choice). `"reserved"` is the screen's own mark, for a value
   * set to change on a later date: the field is marked as reserved and shows no previous value.
   */
  readonly changeMark?: false | "reserved";
}

/** The state a field is marked with: changed since the form opened, reserved to change later, or refused. */
export type RecordMarkTone = "changed" | "reserved" | "error";

/** What a field explains of itself behind its info button: a text and the conditions its value meets. */
export interface RecordFieldInfo {
  readonly text?: string;
  /** Conditions the value meets or not (longer than the send log), each marked met, unmet or a caution. */
  readonly checks?: readonly { readonly label: string; readonly state: "met" | "unmet" | "warning" }[];
}

/** What a field says of itself in a settings row: facts under its name and what it covers. */
export interface RecordFieldRow {
  /** Facts under the name, each a caption and its value. */
  readonly facts?: readonly { readonly label: string; readonly value: string }[];
  /** What the setting covers, listed in the middle column. */
  readonly covers?: readonly string[];
}

/** How far the read behind a `tree` or a `treeMulti` field has come. */
export interface RecordTreeRead {
  /** The tree is being read: its list says so. */
  readonly loading?: boolean;
  /**
   * Why the tree was not read, as `optionsUnread` judges it: `failed` says so in the open list, where
   * it would say that nothing was found, and `denied` closes the field with the reason under it.
   */
  readonly unread?: OptionsUnread;
  /** Reads the tree again, usually the query's `refetch`: the press beside the sentence of a failed read. */
  readonly onRetry?: () => void;
  /** What the open tree says where a search finds nothing, for a tree that holds some of the records a reader knows: which ones. */
  readonly emptyText?: string;
}

/**
 * One condition of {@link FieldCommon.shownWhen}: the field read, and either the values it may
 * hold or whether it holds a value at all.
 */
export type RecordFieldCondition = { readonly field: string; readonly is: readonly (string | boolean)[] } | { readonly field: string; readonly filled: boolean };

/**
 * A value a form offers to write into a field, which the reader would otherwise have to look up
 * and type (the address the server sees them at).
 */
export interface RecordFieldOffer {
  /** The words of the button that writes it (「내 주소 입력」). */
  readonly label: string;
  /**
   * What pressing the button writes into the field: a value the form already knows, or one the
   * screen looks up when the button is pressed (a postcode search in a dialog of its own). A
   * lookup that answers nothing, because the reader left it, writes nothing. What the answer
   * writes into other fields is the form's `derive`.
   */
  readonly value: string | (() => string | undefined | Promise<string | undefined>);
}

/**
 * Writes what an offer's button was pressed for: a value the form already knows at once, the
 * answer of a lookup once the screen gives it, and nothing where the lookup answers nothing.
 *
 * @param offer the offer whose button was pressed
 * @param write what writes a value into the field
 */
export function writeOffer(offer: RecordFieldOffer, write: (value: string) => void): void {
  if (typeof offer.value !== "function") {
    write(offer.value);
    return;
  }
  void Promise.resolve(offer.value()).then((answer) => {
    if (answer !== undefined) write(answer);
  });
}

/** How a signature was given: by the signer, by a delegate (drawn with 「代」), or by a proxy. */
export type SignatureActing = "SELF" | "DELEGATED" | "PROXY";

/** A signature a `signature` field holds. */
export interface SignatureValue {
  readonly name: string;
  /** When it was given, as an instant string. */
  readonly at: string;
  readonly acting?: SignatureActing;
  /** The drawn signature as a PNG data URL, while it has not been uploaded yet. */
  readonly dataUrl?: string;
}

/** An attachment a field holds: evidence plus which of the field's requested kinds it answers. */
export interface FieldEvidence extends EvidenceItem {
  /** One of the field's `evidenceKinds`; absent where the field asks for no particular kind. */
  readonly evidenceKind?: string;
}

/** The two sides of a `checkPair` field. */
export interface CheckPairValue {
  readonly performed: boolean | null;
  readonly verified: boolean | null;
}

/** A verdict a `verdict` field holds. */
export type VerdictChoice = "GOOD" | "BAD" | "NOT_APPLICABLE";

/** A `verdict` field's value: the choice, and the reason when it does not apply. */
export interface VerdictValue {
  readonly value: VerdictChoice | null;
  readonly note?: string;
  /** The item's name, on a row the filler names. */
  readonly name?: string;
}

/** A `choiceWithDetail` field's value: the chosen option and the text the 「other」 option opens. */
/** A column of a {@link RecordFormField} of kind `row`. */
export interface RecordRowColumn {
  readonly key: string;
  readonly label: string;
  /** Set for a column answered by one of a few words (상 · 중 · 하); free text otherwise. */
  readonly options?: readonly RecordOption[];
  /** Set for a column answered by one tick (「확인(√)」); stored as "true" or absent. */
  readonly tick?: boolean;
  /** Set for a column the form fills (the company a register row is for); drawn as its value, not a control. */
  readonly readOnly?: boolean;
}

export interface ChoiceDetailValue {
  readonly choice: string | null;
  readonly detail?: string;
}

/**
 * What a date field says of one day (at its local midnight): closed with a reason (a holiday, a day the
 * place does not work), marked with one, or nothing. The server still judges the date that is sent.
 */
export type RecordDayState = (date: Date) => CalendarDayState | undefined;

/** A `range` field's value: a from-to period, both ends as strings of the field's granularity. */
export interface RangeValue {
  readonly from?: string;
  readonly to?: string;
}

/** One field of a {@link RecordForm} or a {@link SettingsForm}, declared rather than drawn. */
export type RecordFormField =
  /** `offer` draws a button beside the input that writes a value the form already knows, or one the screen looks up. */
  /**
   * `suggestions` are values already in use, offered under the input as the reader types; a value
   * that is not among them is accepted as it is typed.
   */
  | ({ readonly kind: "text" | "email"; readonly value?: string; readonly offer?: RecordFieldOffer; readonly suggestions?: readonly string[] } & FieldCommon)
  | ({ readonly kind: "textarea"; readonly value?: string } & FieldCommon)
  /**
   * A formatted document written in the editor (terms, a notice): the value is the editor's own, a
   * string, and an emptied document is `""`. `tools` is how much of the editor's toolbar is drawn,
   * and `height` the room it opens with, in pixels.
   */
  /**
   * One file kept with the record through its attachment endpoints (the PDF of a document): it is
   * uploaded when picked. `value` is the id of the file the record holds, `""` for none; the form
   * holds a `RecordFormFile`, the file's id with the description the reader changed, and sends it.
   */
  | ({ readonly kind: "file"; readonly value?: string; readonly source: RecordFileSource; readonly accept: RecordFileRule } & FieldCommon)
  /**
   * One picture kept with the record through its attachment endpoints, drawn small once picked: it
   * is uploaded when picked, and the value is the picture's id, `""` for none. Taking it away
   * clears the id and leaves the stored file, which a saved record may still show.
   */
  | ({ readonly kind: "image"; readonly value?: string; readonly source: RecordFileSource; readonly accept: RecordFileRule } & FieldCommon)
  /**
   * One file the server encrypts as it stores it and issues no address for (an ID document): the
   * field draws its name and size and nothing of its content. It is uploaded when picked and
   * deleted at once when removed, and the value is the file's id, `""` for none. A file picked in this
   * edit is previewed from the reader's own copy until the form closes. `onView` opens
   * the original the way the screen does it (against a reason), for the file the saved record named
   * when the form opened; left out, no original is offered. `viewLabel` is the word on that button.
   */
  | ({ readonly kind: "sealedFile"; readonly value?: string; readonly source: RecordFileSource; readonly accept: RecordFileRule; readonly onView?: (attachmentId: string) => void; readonly viewLabel?: string } & FieldCommon)
  | ({ readonly kind: "richText"; readonly value?: string; readonly tools?: "basic" | "standard" | "advanced"; readonly height?: number } & FieldCommon)
  /**
   * A country, picked from a list the reader can search by the country's name in their language,
   * its English name or its code, each drawn with its flag. The value is the ISO 3166-1 alpha-2
   * code, `""` for none: a nationality, where a plain select of some 250 countries makes the reader
   * scroll for the one they want. The empty field reads 「국가 선택」 and the search 「국가 검색...」,
   * the framework's words: the framework's field takes one placeholder for both. `locatable: false`
   * leaves out the button that picks the country of the reader's time zone, for a value the
   * reader's own location says nothing of (a visitor's nationality).
   */
  | ({ readonly kind: "country"; readonly value?: string; readonly locatable?: boolean } & FieldCommon)
  /** A phone number, written with the calling code of a country the reader picks; `defaultCountry` is the one it opens on. */
  | ({ readonly kind: "phone"; readonly value?: string; readonly defaultCountry?: string } & FieldCommon)
  /**
   * A value written and never read back: drawn as a password input, opened empty every time, with
   * the button that shows what was typed. `offer` writes a value the reader does not make up
   * themselves (a key the server generates), and its button stands in that one's place.
   * `autoComplete` is what the browser's password manager is told of the value: a new password unless
   * said otherwise, so that it never fills the reader's own sign-in into a key or a new account.
   */
  | ({ readonly kind: "password"; readonly value?: string; readonly offer?: RecordFieldOffer; readonly autoComplete?: "new-password" | "current-password" } & FieldCommon)
  /** One text per content language, edited a language at a time; filled when any language is. */
  /**
   * `languageSelectorPlacement` overrides the installation's choice (`UIProvider`
   * `defaults.languageSelectorPlacement`) of where the language selector is drawn. `requiredLanguage` is the language a
   * required text is asked for in, where the server takes no other in its place: the form counts the text as answered,
   * and lets it be sent, only once that language has one, and a save without it opens the field on it. While another
   * language alone holds a text, `requiredText` stands under the field, since the text on screen looks answered.
   */
  | ({ readonly kind: "i18nText"; readonly value?: Readonly<Record<string, string>>; readonly multiline?: boolean; readonly languageSelectorPlacement?: LanguageSelectorPlacement; readonly requiredLanguage?: string } & FieldCommon)
  /**
   * A whole number, or one with decimals (`decimals`). `units` offers a unit the reader selects beside the amount: it is kept as a form value
   * of its own under `units.key`, the chosen option gives the amount its `min`, `max` and unit label
   * in place of the field's, and the screen's `derive` converts the amount when the unit changes.
   */
  | ({ readonly kind: "number"; readonly value?: number | null; readonly unit?: RecordFieldUnit; readonly min?: number; readonly max?: number; readonly units?: RecordFieldUnits;
      /**
       * What becomes of a typed value outside `min` and `max`. `refuse` (the default): it stays as
       * typed, the field says the limit at once and the form is not saved while it stands; one
       * bound is enough. `clamp`: it is brought back inside the bounds without a word, which suits
       * only a box that has nowhere to say what is wrong.
       */
      readonly outOfRange?: "clamp" | "refuse";
      /**
       * Whether the value may have decimals. Left out, the field takes whole numbers alone and says
       * so of any other at once, as it says its limits: a server that keeps a whole number drops the
       * rest without a word.
       */
      readonly decimals?: boolean;
    } & FieldCommon)
  /**
   * One choice from a list. `clearable` draws a control that returns an optional field to no value,
   * which a select otherwise cannot do once something is picked (frontend invariant #75), and
   * `clearLabel` names that entry where the absence has a name of its own (「every chip」); without it
   * the entry reads as the field's prompt.
   */
  | ({ readonly kind: "select"; readonly value?: string; readonly options: readonly RecordOption[]; readonly clearable?: boolean; readonly clearLabel?: string } & FieldCommon)
  /**
   * One choice of a few, every option visible at once as a row of radio buttons. `cards` is for
   * options that are each read with what choosing them means (a way of sending mail, a plan): they
   * are drawn as a grid of cards across the section's row, a label and its `description` on each,
   * still one radio group.
   */
  | ({ readonly kind: "radio"; readonly value?: string; readonly options: readonly RecordOption[]; readonly cards?: boolean } & FieldCommon)
  | ({ readonly kind: "multi"; readonly value?: readonly string[]; readonly options: readonly RecordOption[] } & FieldCommon)
  /**
   * One choice from a hierarchy, picked on its tree. `disabledValue` is a node that cannot be chosen
   * (a record cannot stand under itself). Closed with nothing picked, a `tree` and a `treeMulti`
   * ask as a `reference` field does, with the framework's prompt (`field.selectOption`), unless the
   * field gives a `placeholder`. Both take {@link RecordTreeRead}.
   */
  | ({ readonly kind: "tree"; readonly value?: string; readonly nodes: readonly RecordTreeChoice[]; readonly disabledValue?: string } & RecordTreeRead & FieldCommon)
  /** Several choices from a hierarchy, picked on its tree. */
  /** `reveal` is the value of a node the reader came for: the tree opens with the branches above it open and its row in view. */
  /**
   * `cascade`: checking a folder chooses every choosable node under it and only those are stored; a
   * folder all of whose nodes are chosen reads as one chosen value with their count and `countUnit`
   * (「영업1팀 3명」). `limit`: the most values chosen at once, counted under the tree as `n / limit`.
   */
  | ({ readonly kind: "treeMulti"; readonly value?: readonly string[]; readonly nodes: readonly RecordTreeChoice[]; readonly reveal?: string; readonly cascade?: boolean; readonly limit?: number; readonly countUnit?: string } & RecordTreeRead & FieldCommon)
  /**
   * A calendar day 「yyyy-MM-dd」. `dayState` closes days and marks them, each with its reason, as the framework
   * calendar's `dayState` does. `min` and `max` are the first and the last day that can be picked, and the way to
   * another month stops at theirs: a day closed by them says no reason, so a day whose reason is worth reading
   * is closed by `dayState` and the bound is put outside it.
   */
  | ({ readonly kind: "date"; readonly value?: string; readonly min?: string; readonly max?: string; readonly dayState?: RecordDayState } & FieldCommon)
  /** A place picked on a map: its coordinates. A required one asks for a place other than zero and zero. */
  | ({ readonly kind: "place"; readonly value?: RecordPlace | null } & FieldCommon)
  /**
   * A one-time code of `length` digits, one box per digit. `invalid` marks the whole group as
   * refused with that message, for a code the server rejected (the form cannot know it is wrong).
   */
  | ({ readonly kind: "otp"; readonly value?: string; readonly length: number; readonly invalid?: string } & FieldCommon)
  | ({ readonly kind: "switch"; readonly value?: boolean } & FieldCommon)
  /**
   * An absolute instant entered in the record's own time zone (an IANA id). `min` and `max` are the earliest and
   * the latest instant that can be picked: a day outside them cannot be pressed, nor an hour or a minute of a day
   * they cut. What is sent is still judged by the screen and the server.
   */
  | ({ readonly kind: "datetime"; readonly value?: string; readonly zone: string; readonly min?: string; readonly max?: string; readonly dayState?: RecordDayState } & FieldCommon)
  /** A wall-clock time 「HH:mm」; `clearable` lets it return to unset. */
  | ({ readonly kind: "time"; readonly value?: string | null; readonly clearable?: boolean } & FieldCommon)
  /** A month 「yyyy-MM」. */
  | ({ readonly kind: "month"; readonly value?: string } & FieldCommon)
  /** A period whose start must come before its end. */
  | ({ readonly kind: "range"; readonly value?: RangeValue; readonly granularity: "date" | "datetime"; readonly zone?: string; readonly dayState?: RecordDayState } & FieldCommon)
  /** A yes or no question that starts unanswered. */
  | ({ readonly kind: "check"; readonly value?: boolean | null } & FieldCommon)
  /**
   * One row of a source table the form repeats (a procedure, a hazard and its control): a cell per
   * column, free text or one of the column's options. Rows of one table are drawn as one table.
   */
  | ({ readonly kind: "row"; readonly value?: Readonly<Record<string, string>>; readonly columns: readonly RecordRowColumn[] } & FieldCommon)
  /** One tick box a paper form prints beside an item (□ 화재): ticked or not, no third answer. */
  | ({ readonly kind: "tick"; readonly value?: boolean } & FieldCommon)
  /**
   * One record picked through a server search; `peek` with `peekKind` draws a preview button. `emptyText` stands in the
   * open list in place of the kit's own word when nothing is found: a search over a part of the records says so there.
   */
  | ({ readonly kind: "reference"; readonly value?: string; readonly search: EntitySearch; readonly emptyText?: string; readonly peek?: boolean; readonly peekKind?: string } & FieldCommon)
  /**
   * Several records picked through a server search. The list stays open while records are picked,
   * marks what is picked, and a second press on a marked row takes the record back; Escape, a press
   * outside and the field's toggle close it.
   */
  | ({ readonly kind: "referenceMulti"; readonly value?: readonly string[]; readonly search: EntitySearch; readonly emptyText?: string } & FieldCommon)
  /**
   * Evidence attached through `onAdd`. Each of `evidenceKinds` missing from the value is drawn as
   * an empty slot, and a required field needs every one of them.
   */
  | ({
      readonly kind: "attachment";
      readonly value?: readonly FieldEvidence[];
      readonly evidenceKinds: readonly string[];
      /** Captures one attachment of the kind asked for; resolves to nothing when cancelled. */
      readonly onAdd?: (evidenceKind: string) => Promise<FieldEvidence | null>;
    } & FieldCommon)
  /** The signer's own signature, captured on a pad; `signer` is a signature already given. */
  | ({
      readonly kind: "signature";
      readonly role: string;
      readonly signer?: SignatureValue;
      readonly signerName?: string;
      /** What the signature attests, written above the pad (「TBM 내용을 듣고 이해했습니다」). */
      readonly statement?: string;
    } & FieldCommon)
  /** One item confirmed by two parties, each on their own side; only `editable` takes input. */
  | ({
      readonly kind: "checkPair";
      readonly performed?: boolean | null;
      readonly verified?: boolean | null;
      readonly performedBy?: string;
      readonly verifiedBy?: string;
      readonly editable: "performed" | "verified" | "none";
      /** The two side captions, such as 「조치」 and 「확인」. */
      readonly sideLabels: readonly [string, string];
      /**
       * A third cell the source prints on the row, entered beside the ticks: the item's own name on a
       * row left blank for the filler (「자율기재」), or a count (「개소」). Stored under its key.
       */
      readonly extra?: { readonly key: string; readonly label: string; readonly numeric?: boolean };
    } & FieldCommon)
  /** Good, bad or not applicable, in the source's own words; not applicable asks for a reason. */
  | ({
      readonly kind: "verdict";
      readonly value?: VerdictChoice | null;
      readonly labels: readonly [string, string, string];
      readonly note?: string;
      /** The row is left blank on the source for the filler to name the item checked (stored as `name`). */
      readonly named?: boolean;
    } & FieldCommon)
  /** A choice whose `otherValue` option opens a text detail that must then be filled. */
  | ({ readonly kind: "choiceWithDetail"; readonly value?: ChoiceDetailValue; readonly options: readonly RecordOption[]; readonly otherValue: string } & FieldCommon)
  /**
   * Rows of sub-fields the reader adds and removes; `initialRows` is where it starts, and `maxRows`
   * the most it holds, after which no row can be added. A column's `shownWhen` names another column
   * of the same row, so a cell is drawn, and asked for, only on the rows where that column holds one
   * of the values (an approver on the rows whose role is a named person). `ordered` says the order of
   * the rows is part of the answer (the steps of a sequence): each row then has controls that move
   * it up and down. `rowName` is what one row is called, a noun as it stands inside a sentence
   * (`step`): the buttons then say 「단계 추가」 and "Add step" where they say 「행 추가」 and "Add row".
   */
  | ({ readonly kind: "repeat"; readonly columns: readonly RecordFormField[]; readonly rows?: readonly Record<string, unknown>[]; readonly initialRows: number; readonly maxRows?: number; readonly ordered?: boolean; readonly rowName?: string } & FieldCommon)
  /** An icon picked from the icon catalogue; the value is the icon's name, `""` for none. */
  | ({ readonly kind: "icon"; readonly value?: string } & FieldCommon)
  /**
   * A part of the record the screen draws itself, where no declared kind expresses it (the
   * questions of an exam, grouped and ordered). The form keeps its value with the other fields: it
   * is sent with them, a change of it is a change of the form, and a refusal that names it is
   * handed to its body. `summary` is what a stepped form's review says of the value. `unsettled`
   * answers whether the body says that something is still missing for the values as they stand: the
   * form then counts its required fields and never says that they are complete over that warning.
   */
  | ({ readonly kind: "part"; readonly value?: unknown; readonly unsettled?: (values: Readonly<Record<string, unknown>>) => boolean; readonly render: (part: RecordFormPart) => ReactNode; readonly summary?: (value: unknown) => string } & FieldCommon);

/** What a `part` field hands the body the screen draws. */
export interface RecordFormPart {
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  /** The form's values as they stand, by field key: what the body depends on beyond its own value. */
  readonly values: Readonly<Record<string, unknown>>;
  /**
   * What the server said when it refused the last submit about the part and about anything inside
   * it, by the path the server named (`exam.sections[0].name`), in the reader's language. The
   * form draws the message that names the part itself; every message about something inside it is
   * the body's to draw, on the cell it is about or, where it has no such cell, at its head.
   */
  readonly refused: Readonly<Record<string, string>>;
  /** Whether the form shows its errors now, which a body with required cells of its own follows. */
  readonly errorsShown: boolean;
  /**
   * What the form says under the field about the part as a whole, whoever said it: the form's
   * required check, the screen's own check (`fieldErrors`) or the server. A body of one control
   * marks that control by it and draws no message of its own.
   */
  readonly message?: string;
  readonly disabled: boolean;
}

/** The kinds a field can be. */
export type RecordFormFieldKind = RecordFormField["kind"];

/** What a section's `badges` read: the values as they stand, the keys that differ from the baseline, and the keys that show an error. */
export interface RecordSectionState {
  readonly values: Readonly<Record<string, unknown>>;
  readonly changed: readonly string[];
  readonly errors: readonly string[];
}

/** What the form says beside a field: a hint, or a warning that draws in the warning tone in place of the hint. */
export interface RecordFieldNotice {
  readonly text: string;
  readonly tone?: "hint" | "warning";
}

/** One section of fields. */
export interface RecordFormSection {
  readonly key: string;
  readonly title?: string;
  readonly fields: readonly RecordFormField[];
  /** Two columns where the fields are short; one where they are sentences. */
  readonly columns?: 1 | 2;
  /** What the section is for, under its heading; a stepped form draws it as the lede of the step. */
  readonly description?: string;
  /**
   * The key of the tab of `RecordFormProps.tabs` the section stands on. A section that names none,
   * or a tab the form does not declare, stands on the first tab. A form without tabs ignores it.
   */
  readonly tab?: string;
  /**
   * Behaviour: the reader may fold the section away, on a page of several long sections read one at
   * a time (an installation's settings). The section is drawn as a card whose title stands on a
   * header button, opens open, and opens again by itself when a submit finds an error inside it. A
   * stepped form ignores it, since it draws one section at a time.
   */
  readonly foldable?: boolean;
  /**
   * The order the section's fields are drawn in for the values the form holds, as their keys: an
   * address whose lines come before its region in one country and after it in another. A field
   * the answer leaves out follows the named ones in its declared place; a key the section does
   * not hold is passed over. Absent, the fields are drawn as declared.
   */
  readonly order?: (values: Readonly<Record<string, unknown>>) => readonly string[];
  /**
   * Draws each field as a settings row: its name and what it says of itself (`row.facts`) at the
   * start, what it covers (`row.covers`) in the middle, the input at the end. `columns` is then
   * ignored.
   */
  readonly rows?: boolean;
  /** Badges on the header: a foldable section shows them while folded; another at the end of its title line. */
  readonly badges?: (state: RecordSectionState) => readonly RecordBadge[];
  /** A foldable section shows its `badges` while open too: a count the reader follows while typing in the section. A section that does not fold ignores it. */
  readonly badgesWhenOpen?: boolean;
  /** A verb at the end of the title line (「원문 확인」). Drawn on a section that does not fold; a foldable section ignores it. */
  readonly action?: RecordVerb;
}
