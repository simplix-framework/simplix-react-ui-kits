import { describe, expect, it } from "vitest";

import { columnsOpeningRecord, type RecordRowTarget } from "../record-row-record";
import type { RecordColumn } from "../record-list-types";

interface Row {
  readonly id: string;
  readonly at: string;
  readonly who: string;
  readonly until?: string;
}

const columns: readonly RecordColumn<Row>[] = [
  { key: "at", header: "Signed at", field: "at", width: 176 },
  { key: "who", header: "Signer", field: "who", minWidth: 160 },
  { key: "until", header: "Valid until", field: "until", width: 120 },
];
const recordOf = (row: Row): RecordRowTarget => ({ kind: "signature", id: row.id });
const widthsOf = (rows: readonly Row[], of: (row: Row) => RecordRowTarget | undefined = recordOf) =>
  columnsOpeningRecord(columns, of, () => {}, () => "", rows).map((column) => column.width);

describe("columnsOpeningRecord", () => {
  it("gives the control its own room in a column of a fixed width", () => {
    expect(widthsOf([{ id: "1", at: "Dec 28, 2026, 7:49 PM", who: "Kim" }])).toEqual([204, undefined, 120]);
  });

  it("widens no column that carries no control", () => {
    // The first column holds no value, so the control stands with the name, which is of no fixed width.
    expect(widthsOf([{ id: "1", at: "", who: "Kim" }])).toEqual([176, undefined, 120]);
    expect(widthsOf([{ id: "1", at: "Dec 28", who: "Kim" }], () => undefined)).toEqual([176, undefined, 120]);
    expect(widthsOf([])).toEqual([176, undefined, 120]);
  });
});
