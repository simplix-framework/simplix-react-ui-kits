import { useCallback } from "react";
import { useI18n } from "@simplix-react/i18n/react";
import { useCanWith } from "@simplix-react/access/react";

import { peekRendererFor, type PeekTarget } from "../peek";

import { decideAccess } from "./allowed";
import type { RecordColumn } from "./record-list-types";
import { valueOf } from "./record-list-view";
import type { RecordValue } from "./record-value";
import { referenceLookupFor } from "./reference-state";

/** The record a row of a list inside a detail stands for: its peek kind, its id and the name people call it by. */
export interface RecordRowTarget extends PeekTarget {
  readonly kind: string;
}

/**
 * Which record a row opens, for this reader: the one the screen names, where the app registered a
 * peek for its kind and the reader may read that kind. Anything else is `undefined`, and the row
 * keeps the window of its own values.
 *
 * <p>What a kind requires is the access its reference lookup states, as a reference to it is judged.
 * A list whose rows name several kinds opens its records only for a reader who may read every one.
 *
 * @param rowRecord what the screen says each row stands for
 * @param rows the rows drawn now
 */
export function useRowRecord<Row>(rowRecord: ((row: Row) => RecordRowTarget | undefined) | undefined, rows: readonly Row[]): (row: Row) => RecordRowTarget | undefined {
  const kinds = new Set(rowRecord ? rows.flatMap((row) => rowRecord(row)?.kind ?? []) : []);
  const allowed = useCanWith((can) => [...kinds].every((kind) => decideAccess(referenceLookupFor(kind)?.access, can)));
  return useCallback(
    (row: Row) => {
      const record = allowed ? rowRecord?.(row) : undefined;
      return record && record.id !== "" && peekRendererFor(record.kind) ? record : undefined;
    },
    [allowed, rowRecord],
  );
}

/** A value as the link that opens the row's record, or `undefined` where the value's shape cannot carry one. */
function asRecordLink(value: RecordValue, record: RecordRowTarget, opens: string, open: () => void): RecordValue {
  const named = opens === "" ? {} : { opens };
  if (typeof value === "number" || (typeof value === "string" && value !== "")) return { link: String(value), ...named, onClick: open };
  if (typeof value !== "object" || value === null) return undefined;
  // A name that already opens this same record is the way there; one that opens another record is not.
  if ("link" in value) {
    if (value.onClick || value.href) return value.check?.kind === record.kind && value.check.id === record.id ? value : undefined;
    return { ...value, ...named, onClick: open };
  }
  if (!("text" in value) || value.text === "" || value.block || value.icon || value.code === "display") return undefined;
  const { text, sub, badge, avatar, code } = value;
  return { link: text, ...named, onClick: open, ...(sub ? { sub } : {}), ...(badge ? { badge } : {}), ...(avatar ? { avatar } : {}), ...(code ? { code: true } : {}) };
}

/**
 * What a control that opens a row's record is named by: the record's name and what it is (「Kim Minsu,
 * Recurring grant」), since the same row may name the person too, with a control that opens the person.
 * The kind's word is its entity's `_label`, as {@link useReferenceValue} reads it; a kind with none
 * is named by the record alone.
 */
export function useRowRecordName(): (record: RecordRowTarget) => string {
  const i18n = useI18n();
  return useCallback(
    (record: RecordRowTarget) => {
      const scope = `entity/${record.kind}`;
      const label = i18n?.exists("_label", scope) ? i18n.tn(scope, "_label") : undefined;
      return [record.name, label].filter(Boolean).join(", ");
    },
    [i18n],
  );
}

/**
 * The width in px the control that opens a record takes beside the text of its cell. A fixed width is the measure of
 * the value alone (a time, an identifier), so the control took its room and the hour of a time was cut away.
 */
const OPEN_CONTROL_WIDTH = 28;

/** The first text a row draws: what it is told by where its record gives no name of its own. */
export function rowText<Row>(columns: readonly RecordColumn<Row>[], row: Row): string | undefined {
  for (const column of columns) {
    const value = valueOf(column, row);
    if (typeof value === "number" || (typeof value === "string" && value !== "")) return String(value);
    if (typeof value !== "object" || value === null) continue;
    if ("text" in value && value.text !== "") return value.text;
    if ("link" in value) return value.link;
  }
  return undefined;
}

/**
 * The columns with the row's first text drawn as the way to the row's record. The press on the row
 * itself is the pointer's alone, so without a control in it the row says to no keyboard and to no
 * screen reader that it leads anywhere.
 *
 * @param columns the list's columns
 * @param recordOf the record a row opens, from {@link useRowRecord}
 * @param open opens that record
 * @param nameOf what the control is named by, for a screen reader
 * @param rows the rows drawn now: a column of a fixed width that carries the control of one of them is drawn wider by it
 */
export function columnsOpeningRecord<Row>(
  columns: readonly RecordColumn<Row>[],
  recordOf: (row: Row) => RecordRowTarget | undefined,
  open: (record: RecordRowTarget) => void,
  nameOf: (record: RecordRowTarget) => string,
  rows: readonly Row[] = [],
): RecordColumn<Row>[] {
  const leadOf = (row: Row, record: RecordRowTarget): { readonly key: string; readonly value: RecordValue } | undefined => {
    for (const column of columns) {
      const value = asRecordLink(valueOf(column, row), record, nameOf(record), () => open(record));
      if (value !== undefined) return { key: column.key, value };
    }
    return undefined;
  };
  const leadKeyOf = (row: Row): string | undefined => {
    const record = recordOf(row);
    return record && leadOf(row, record)?.key;
  };
  const leading = new Set(rows.map(leadKeyOf));
  return columns.map((column) => ({
    ...column,
    ...(column.width !== undefined && leading.has(column.key) ? { width: column.width + OPEN_CONTROL_WIDTH } : {}),
    value: (row: Row) => {
      const record = recordOf(row);
      const lead = record ? leadOf(row, record) : undefined;
      return lead?.key === column.key ? lead.value : valueOf(column, row);
    },
  }));
}
