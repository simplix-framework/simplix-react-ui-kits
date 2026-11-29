import { describe, expect, it } from "vitest";
import type { EntityFacet } from "@simplix-react/ui";

import { recordFilterOf, type ContractFilter } from "../record-contract";
import { filterDef } from "../record-list";

const facet: EntityFacet = {
  options: [{ label: "Minji · minji", value: "u-1" }],
  loading: false,
  selectedOptions: [{ label: "Joon · joon", value: "u-2" }],
  onSearch: () => undefined,
};
const enumLabel = (_enum: string, value: string) => value;
const reference: ContractFilter = { kind: "reference", field: "userId" };

describe("a filter over the key of another record", () => {
  it("offers the referenced records by name through the facet the screen supplies", () => {
    const filter = recordFilterOf(reference, "User", enumLabel, { userId: facet });
    expect(filter).toEqual({ kind: "entity", field: "userId", label: "User", facet });
  });

  it("is left out where the screen supplies no facet, instead of asking for a raw id", () => {
    expect(recordFilterOf(reference, "User", enumLabel, undefined)).toBeUndefined();
    expect(recordFilterOf(reference, "User", enumLabel, { teamId: facet })).toBeUndefined();
  });

  it("is a server-searched faceted filter, whose picked values keep their names", () => {
    const def = filterDef({ kind: "entity", field: "userId", label: "User", facet });
    expect(def).toMatchObject({
      type: "faceted",
      field: "userId",
      multiSelect: true,
      display: "dropdown",
      options: facet.options,
      selectedOptions: facet.selectedOptions,
      onSearch: facet.onSearch,
      loading: false,
    });
  });

  it("leaves the other kinds as they were", () => {
    expect(recordFilterOf({ kind: "toggle", field: "pinned" }, "Pinned", enumLabel)).toEqual({ kind: "toggle", field: "pinned", label: "Pinned" });
    expect(recordFilterOf({ kind: "choice", field: "type", options: ["HR"] }, "Type", enumLabel)).toEqual({
      kind: "choice",
      field: "type",
      label: "Type",
      options: [{ value: "HR", label: "HR" }],
    });
  });
});

describe("a filter over a text the reader types a part of", () => {
  it("is a text filter labelled by its field, with no option list", () => {
    const filter = recordFilterOf({ kind: "text", field: "provider" }, "Provider", enumLabel, undefined);
    expect(filter).toEqual({ kind: "text", field: "provider", label: "Provider" });
  });

  it("becomes a text filter definition the filter bar draws", () => {
    const def = filterDef({ kind: "text", field: "provider", label: "Provider" });
    expect(def).toMatchObject({ type: "text", field: "provider", label: "Provider" });
  });
});

describe("a filter over a text the reader types a part of", () => {
  it("offers the default operators when the contract names none", () => {
    expect(recordFilterOf({ kind: "text", field: "provider" }, "Provider", enumLabel)).toEqual({ kind: "text", field: "provider", label: "Provider" });
  });

  it("offers exactly the operators the endpoint accepts on the field, first one the default", () => {
    expect(recordFilterOf({ kind: "text", field: "planCode", operators: ["equals"] }, "Plan", enumLabel)).toEqual({ kind: "text", field: "planCode", label: "Plan", operators: ["equals"] });
    const def = filterDef({ kind: "text", field: "planCode", label: "Plan", operators: ["equals" as never] });
    expect(def).toMatchObject({ type: "text", operators: ["equals"], defaultOperator: "equals" });
  });

  it("drops an operator the filter bar does not know, and falls back to the pair when none is left", () => {
    expect(recordFilterOf({ kind: "text", field: "a", operators: ["contains", "sounds-like"] }, "A", enumLabel)).toMatchObject({ operators: ["contains"] });
    expect(recordFilterOf({ kind: "text", field: "a", operators: ["sounds-like"] }, "A", enumLabel)).toEqual({ kind: "text", field: "a", label: "A" });
  });
});

describe("a period filter", () => {
  it("bounds an instant's picked days in the zone it is given", () => {
    const filter = recordFilterOf({ kind: "dateRange", field: "startsAt" }, "Starts", enumLabel, undefined, "America/New_York");
    expect(filter).toEqual({ kind: "dateRange", field: "startsAt", label: "Starts", dateOnly: false, zone: "America/New_York" });
    expect(filter && filterDef(filter)).toMatchObject({ type: "dateRange", dateOnly: false, displayZone: "America/New_York" });
  });

  it("gives a calendar day no zone, whatever the screen's", () => {
    const filter = recordFilterOf({ kind: "dateRange", field: "validFrom", dateOnly: true }, "From", enumLabel, undefined, "America/New_York");
    expect(filter).toEqual({ kind: "dateRange", field: "validFrom", label: "From", dateOnly: true });
    expect(filter && filterDef(filter)).not.toHaveProperty("displayZone");
  });
});

describe("a toggle that only narrows", () => {
  it("keeps its mark from the contract to the filter bar", () => {
    const filter = recordFilterOf({ kind: "toggle", field: "hasPasskey", onOnly: true }, "Has a passkey", enumLabel);
    expect(filter).toEqual({ kind: "toggle", field: "hasPasskey", label: "Has a passkey", onOnly: true });
    expect(filterDef(filter!)).toEqual({ type: "toggle", field: "hasPasskey", label: "Has a passkey", onOnly: true });
  });

  it("leaves a toggle without the mark asking for false when it is off", () => {
    const filter = recordFilterOf({ kind: "toggle", field: "foreigner" }, "Foreigner", enumLabel);
    expect(filterDef(filter!)).toEqual({ type: "toggle", field: "foreigner", label: "Foreigner" });
  });
});

describe("a filter over a country", () => {
  it("is the filter bar's country control, which commits the picked codes as a set", () => {
    const filter = recordFilterOf({ kind: "country", field: "nationalityCode" }, "Nationality", enumLabel);
    expect(filter).toEqual({ kind: "country", field: "nationalityCode", label: "Nationality" });
    expect(filterDef(filter!)).toEqual({ type: "country", field: "nationalityCode", label: "Nationality" });
  });
});
