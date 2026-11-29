import { describe, expect, it } from "vitest";

import { render } from "./template-typecheck";

/** The context the CLI hands `crud-page.hbs`, with the write operations chosen per case. */
function page(writes: { readonly hasCreate: boolean; readonly hasUpdate: boolean; readonly hasDelete: boolean; readonly timeBuckets?: { readonly field: string; readonly fetch: string } }): string {
  return render("crud-page.hbs", {
    entity: "ledgerEntry",
    EntityPascal: "LedgerEntry",
    entityKebab: "ledger-entry",
    rowIdField: "ledgerEntryId",
    displayNameField: "reason",
    displayNameFields: ["reason"],
    nameContractFields: [{ name: "reason", contractKind: "text" }],
    hookDelete: "useDeleteLedgerEntry",
    accessCreate: "createLedgerEntryAccess",
    accessUpdate: "updateLedgerEntryAccess",
    accessDelete: "deleteLedgerEntryAccess",
    hasForm: writes.hasCreate || writes.hasUpdate,
    ...writes,
  });
}

describe("crud-page.hbs permission gates", () => {
  it("draws no gate and no useAllowed import for an entity nothing writes", () => {
    const text = page({ hasCreate: false, hasUpdate: false, hasDelete: false });
    expect(text).not.toMatch(/\bcan(Create|Edit|Delete)\b/);
    expect(text).not.toContain("useAllowed");
  });

  it("gates each operation the entity has, and only those", () => {
    const text = page({ hasCreate: false, hasUpdate: true, hasDelete: false });
    expect(text).toContain("const canEdit = useAllowed(updateLedgerEntryAccess);");
    expect(text).not.toMatch(/\bcan(Create|Delete)\b/);
  });
});

describe("crud-page.hbs header and time range", () => {
  it("lays down the gated create action as the header's verb", () => {
    const text = page({ hasCreate: true, hasUpdate: false, hasDelete: false });
    expect(text).toContain('actions: headerActions(canCreate ? <PageAction kind="add"');
    expect(text).toContain("blocks.headerActions?.(list)),");
  });

  it("offers the time range over the field the Meta names, counted by the list's counts read", () => {
    const text = page({ hasCreate: false, hasUpdate: false, hasDelete: false, timeBuckets: { field: "runAt", fetch: "getJobCounts" } });
    expect(text).toContain('field: "runAt",');
    expect(text).toContain("readCounts(getJobCounts({ ...query.conditions, ...forcedParams, from: query.from,");
    // A forced value not known yet leaves the counts out, so the strip counts again when it arrives.
    expect(text).toContain("    counts: forcedKnown\n");
    expect(text).toContain("      : undefined,");
    // The blocks' range keeps the generated counts unless it states its own.
    expect(text).toContain("          timeRange: blocks.timeRange ? { ...timeRange, ...blocks.timeRange, filters: list.filters } : timeRange,");
  });

  it("draws no time range and no header verb of its own where the entity has neither, and leaves both to the blocks", () => {
    const text = page({ hasCreate: false, hasUpdate: false, hasDelete: false });
    expect(text).not.toContain("readCounts");
    expect(text).not.toContain("PageAction");
    expect(text).toContain("          actions: blocks.headerActions?.(list),");
    expect(text).toContain("          timeRange: blocks.timeRange ? { ...blocks.timeRange, filters: list.filters } : undefined,");
  });
});

describe("crud-page.hbs record name", () => {
  it("names the record by every declared field, joined in order", () => {
    const text = render("crud-page.hbs", {
      entity: "ledgerEntry",
      EntityPascal: "LedgerEntry",
      entityKebab: "ledger-entry",
      rowIdField: "ledgerEntryId",
      displayNameField: "reason",
      displayNameFields: ["reason", "period"],
      nameContractFields: [{ name: "reason", contractKind: "text" }, { name: "period", contractKind: "instant" }],
      hookDelete: "useDeleteLedgerEntry",
      accessDelete: "deleteLedgerEntryAccess",
      hasDelete: true,
    });
    expect(text).toContain('{ name: "reason", kind: "text" },\n  { name: "period", kind: "instant" },');
    expect(text).toContain("const nameOf = (row: object) => contract.recordName(NAME_FIELDS, row as Readonly<Record<string, unknown>>);");
  });
});

describe("crud-page.hbs delete", () => {
  it("says a deleted record in a toast before it returns to the list, and only where the entity deletes", () => {
    const text = page({ hasCreate: false, hasUpdate: false, hasDelete: true });
    expect(text).toContain("const announce = useAnnounceOutcome();");
    expect(text).toContain("announce({ message: words.deleted });");
    expect(text.indexOf("announce({")).toBeLessThan(text.indexOf("onNavigate({ tab: search.tab, filters: search.filters });"));
    const without = page({ hasCreate: true, hasUpdate: true, hasDelete: false });
    expect(without).not.toContain("useAnnounceOutcome");
  });

  // `onNavigate({})` took the reader to an unfiltered first tab: the list they deleted from is the one
  // they come back to, with the filters and the tab they had narrowed it to.
  it("returns to the list the reader left, with its tab and its filters, never to a bare address", () => {
    const text = page({ hasCreate: false, hasUpdate: false, hasDelete: true });
    expect(text).toContain("onNavigate({ tab: search.tab, filters: search.filters });");
    expect(text).not.toContain("onNavigate({})");
  });
});
