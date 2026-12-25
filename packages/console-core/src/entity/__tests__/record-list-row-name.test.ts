/** What a row is called where its move is spoken: what its naming columns draw, never the stored field. */
import { describe, expect, it } from "vitest";

import type { RecordColumn } from "../record-list-types";
import { rowNameOf } from "../record-list-view";

interface Permission {
  readonly code: string;
  readonly name?: string;
}

const code: RecordColumn<Permission> = { key: "code", field: "code", header: "Code" };
const name: RecordColumn<Permission> = { key: "name", field: "name", header: "Name", hideable: false, value: (row) => (row.name ? { text: `Drawn ${row.name}` } : null) };

describe("rowNameOf", () => {
  it("reads the naming column as it is drawn", () => {
    expect(rowNameOf([code, name], { code: "USER_ADMIN", name: "Accounts" })).toBe("Drawn Accounts");
  });

  it("falls to the leading column where none is said to name the row", () => {
    expect(rowNameOf([code], { code: "Lobby" })).toBe("Lobby");
  });

  it("says nothing of a row whose naming column draws nothing", () => {
    expect(rowNameOf([code, name], { code: "USER_ADMIN" })).toBeUndefined();
  });
});
