import { describe, expect, it } from "vitest";
import { SearchOperator } from "@simplix-react/ui";

import { recordFilterOf } from "../record-contract";
import { filterDef } from "../record-list";

const enumLabel = (name: string, value: string) => `${name}:${value}`;

describe("a text filter over a closed set of values", () => {
  it("offers the values to pick from, each under its enum's label, matched by the field's operator", () => {
    const filter = recordFilterOf<{ channels: string }>({ kind: "text", field: "channels", operators: ["contains"], options: ["DESK", "KIOSK"], enumName: "Channel" }, "Channels", enumLabel);
    expect(filter).toEqual({
      kind: "text",
      field: "channels",
      label: "Channels",
      operators: ["contains"],
      options: [
        { value: "DESK", label: "Channel:DESK" },
        { value: "KIOSK", label: "Channel:KIOSK" },
      ],
    });
    expect(filter && filterDef(filter)).toMatchObject({ type: "text", field: "channels", operators: ["contains"], defaultOperator: "contains", options: [{ value: "DESK", label: "Channel:DESK" }, { value: "KIOSK", label: "Channel:KIOSK" }] });
  });

  it("labels a value by itself where no enum is named", () => {
    expect(recordFilterOf({ kind: "text", field: "tier", options: ["gold"] }, "Tier", enumLabel)).toMatchObject({ options: [{ value: "gold", label: "gold" }] });
  });

  it("leaves a text the reader types without options", () => {
    const filter = recordFilterOf<{ name: string }>({ kind: "text", field: "name" }, "Name", enumLabel);
    expect(filter).toEqual({ kind: "text", field: "name", label: "Name" });
    expect(filter && "options" in filterDef(filter)).toBe(false);
  });

  it("hands a required filter to the filter bar as required, and leaves any other optional", () => {
    expect(filterDef<{ scope: string }>({ kind: "text", field: "scope", label: "Scope", operators: [SearchOperator.EQUALS], options: [{ value: "pending", label: "Pending" }], required: true })).toMatchObject({ type: "text", field: "scope", required: true });
    expect("required" in filterDef<{ name: string }>({ kind: "text", field: "name", label: "Name" })).toBe(false);
  });
});
