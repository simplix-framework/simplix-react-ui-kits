import { describe, expect, it } from "vitest";

import { render } from "./template-typecheck";

/**
 * A list that reorders by drag owns the record's order, so the generated form leaves the order
 * field out and a create sends the default the drag starts from. The CLI picks the fields a form
 * writes (`formFields`, without the order field under a drag) and the template renders them.
 */
const fields = [
  { name: "name", contractKind: "text" },
  { name: "sortOrder", contractKind: "number" },
];
const unordered = fields.filter((field) => field.name !== "sortOrder");
const context = {
  entity: "voice",
  EntityPascal: "Voice",
  entityPath: "/api/v1/voice",
  packageName: "@test/domain-voice",
  hookGet: "useGetVoice",
  hookCreate: "useCreateVoice",
  hookUpdate: "useUpdateVoice",
  hasUpdate: true,
  formFields: fields,
};

describe("the generated form under a list that reorders by drag", () => {
  it("leaves the order field out and sends the default on create", async () => {
    const out = await render("form.hbs", { ...context, formFields: unordered, formOrderField: "sortOrder" });
    expect(out).not.toContain('name: "sortOrder"');
    expect(out).toContain("{ sortOrder: 0, ...written }");
  });

  it("keeps the order field where nothing reorders", async () => {
    const out = await render("form.hbs", context);
    expect(out).toContain('name: "sortOrder"');
    expect(out).not.toContain("sortOrder: 0");
  });
});

describe("the generated form for a new record", () => {
  it("states the contract's default of a field", async () => {
    const out = await render("form.hbs", { ...context, formFields: [{ name: "active", contractKind: "boolean", defaultLiteral: "true" }] });
    expect(out).toContain('{ name: "active", kind: "boolean", defaultValue: true }');
  });
});

describe("the generated form for a contract that edits and never creates", () => {
  it("sends only the update and names no create hook", async () => {
    const out = await render("form.hbs", { ...context, hookCreate: undefined });
    expect(out).not.toContain("create.mutateAsync");
    expect(out).not.toContain("useCreateVoice");
    expect(out).toContain("if (props.voiceId) await update.mutateAsync");
  });

  it("keeps both branches when the contract creates too", async () => {
    const out = await render("form.hbs", context);
    // One statement holds what either save answered, so the form can hand the page a created record's id.
    expect(out).toContain("const saved: unknown = editing && props.voiceId ? await update.mutateAsync(");
    expect(out).toContain(": await create.mutateAsync({ data: body } as never);");
  });
});

describe("the generated form for a field only a verb moves", () => {
  const verbOnly = [{ name: "enabled", defaultLiteral: "true" }];

  it("draws no control for it and starts a new record at the contract's default", async () => {
    const out = await render("form.hbs", { ...context, verbOnlyCreateDefaults: verbOnly });
    expect(out).not.toContain('name: "enabled"');
    expect(out).toContain("const body = editing && row ? { ...row, ...written } : { enabled: true, ...written };");
    expect(out).toContain("Only a verb moves `enabled`");
  });

  it("sends the order field's start and the verb's default together under a drag", async () => {
    const out = await render("form.hbs", { ...context, formFields: unordered, formOrderField: "sortOrder", verbOnlyCreateDefaults: verbOnly });
    expect(out).toContain("{ sortOrder: 0, enabled: true, ...written }");
  });

  it("names every such field in its note", async () => {
    const out = await render("form.hbs", { ...context, verbOnlyCreateDefaults: [...verbOnly, { name: "editable", defaultLiteral: "true" }, { name: "kind", defaultLiteral: '"A"' }] });
    expect(out).toContain("Only a verb moves `enabled`, `editable` and `kind`");
    expect(out).toContain('{ enabled: true, editable: true, kind: "A", ...written }');
  });

  it("leaves a form with none as it was", async () => {
    const out = await render("form.hbs", { ...context, verbOnlyCreateDefaults: [] });
    expect(out).toContain("const body = editing && row ? { ...row, ...written } : written;");
    expect(out).not.toContain("Only a verb moves");
  });
});
