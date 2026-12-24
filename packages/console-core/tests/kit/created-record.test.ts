import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { render, typecheck, virtualRoot } from "./template-typecheck";

/**
 * What a generated screen does after a create and when a record cannot be read: the page opens the
 * record the create answered with, and an edit form whose read failed says so in the pane with the
 * way to read again. The record itself needs nothing here: the kit offers the retry on its notice.
 */

const field = { name: "name", contractKind: "text" };

/** The context the CLI hands the widget templates for an entity with every operation. */
const context = {
  entity: "product",
  EntityPascal: "Product",
  entityPath: "/api/v1/product",
  packageName: "@test/domain-product",
  rowIdField: "productId",
  displayNameField: "name",
  displayNameFields: ["name"],
  nameContractFields: [{ name: "name", contractKind: "text" }],
  hookGet: "useGetProduct",
  hookCreate: "useCreateProduct",
  hookUpdate: "useUpdateProduct",
  hasUpdate: true,
  fields: [field],
  formFields: [field],
  detailFields: [field],
  listFields: [field],
  holders: [],
};

const widgetsDir = join(virtualRoot, "modules", "mymod", "src", "widgets", "product");

const domainStub = `
import type { OrvalMutationLike } from "@simplix-react/ui";

export interface ProductDetail { readonly productId: string; readonly name?: string }
export declare function useGetProduct(id: string, options?: unknown): { readonly data?: ProductDetail; readonly isLoading: boolean; readonly isError: boolean; readonly error: unknown; readonly refetch: () => Promise<unknown> };
export declare function useCreateProduct(options?: unknown): OrvalMutationLike;
export declare function useUpdateProduct(options?: unknown): OrvalMutationLike;
`;

function check(widget: "form", source: string): string[] {
  const file = join(widgetsDir, `${widget}.tsx`);
  return typecheck({ [file]: source, [join(virtualRoot, "domain-product.ts")]: domainStub }, [file]);
}

describe("the generated form after a create", () => {
  it("hands the page the id of the record the create answered with", () => {
    const source = render("form.hbs", context);
    expect(source).toContain("readonly onSuccess?: (createdId?: string) => void;");
    expect(source).toContain("const saved: unknown = editing && props.productId ? await update.mutateAsync({ id: props.productId, data: body } as never) : await create.mutateAsync({ data: body } as never);");
    expect(source).toContain('props.onSuccess?.(editing ? undefined : createdRecordId(saved, "productId"));');
    expect(source).toMatch(/import \{[^}]*\bcreatedRecordId\b[^}]*\} from "@simplix-react\/ui";/);
    expect(check("form", source)).toEqual([]);
  });

  it("hands it the id where the entity is only created", () => {
    const source = render("form.hbs", { ...context, hasUpdate: false, hookUpdate: undefined, hookGet: undefined });
    expect(source).toContain("const saved: unknown = await create.mutateAsync({ data: body } as never);");
    expect(source).toContain('props.onSuccess?.(createdRecordId(saved, "productId"));');
    expect(check("form", source)).toEqual([]);
  });

  it("names no record where the contract has no create", () => {
    const source = render("form.hbs", { ...context, hookCreate: undefined });
    expect(source).not.toContain("createdRecordId");
    expect(source).toContain("props.onSuccess?.();");
    expect(check("form", source)).toEqual([]);
  });
});

describe("a generated page after a create", () => {
  const page = {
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
    hasForm: true,
    hasCreate: true,
    hasUpdate: true,
    hasDelete: true,
  };

  it.each(["crud-page.hbs", "tree-crud-page.hbs"])("opens the record it created, and its list when the create named none (%s)", (template) => {
    const source = render(template, page);
    // The id is stated optional, so the page compiles against a form that hands over none.
    expect(source).toContain("onSuccess={(createdId?: string) => (createdId ? nav.showDetail(createdId) : nav.showList())}");
    expect(source).not.toContain("onSuccess={nav.showList}");
    // A saved edit still opens the record it edited.
    expect(source).toContain("onSuccess={() => nav.showDetail(id)}");
  });
});

describe("a generated edit form whose read failed", () => {
  it("draws the failure in the pane, with the way to read again and to close, and leaves the error dialog out", () => {
    const source = render("form.hbs", context);
    expect(source).toContain('const { data, isLoading, isError, error, refetch } = useGetProduct(props.productId ?? "", { query: { enabled: editing, gcTime: 0, meta: RECORD_READ_META } });');
    const failure = "if (editing && isError && !data) return <RecordReadFailure title={words.editTitle} record={words.label} error={error} onRetry={() => void refetch()} onClose={props.onClose} />;";
    expect(source).toContain(failure);
    // Before the fallback that draws the read as running or as nothing.
    expect(source.indexOf(failure)).toBeLessThan(source.indexOf("<QueryFallback isLoading={isLoading} />"));
    expect(check("form", source)).toEqual([]);
  });

  it("reads nothing, and so draws no failure, where the entity is only created", () => {
    const source = render("form.hbs", { ...context, hasUpdate: false, hookUpdate: undefined, hookGet: undefined });
    expect(source).not.toContain("RecordReadFailure");
    expect(source).not.toContain("RECORD_READ_META");
  });
});
