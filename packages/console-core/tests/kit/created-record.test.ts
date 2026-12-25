import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { context as pageContext, domainStub as pageDomain, pageDir, widgetsDir, widgetsStub } from "./crud-page-fixture";
import { render, typecheck, virtualRoot } from "./template-typecheck";

/**
 * What a generated screen does with the forms it draws: the page opens the record a create answered
 * with, an address asks for no form its reader may not use, and an edit sends back the read it was
 * built on. A form whose record could not be read needs nothing here: the page draws the reason, the
 * retry and the way out around every form (`RecordPaneFallback`).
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

const formDomain = `
import type { OrvalMutationLike } from "@simplix-react/ui";

export interface ProductDetail { readonly productId: string; readonly name?: string; readonly updatedAt?: string }
export declare function useGetProduct(id: string, options?: unknown): { readonly data?: ProductDetail; readonly isLoading: boolean; readonly isError: boolean };
export declare function useCreateProduct(options?: unknown): OrvalMutationLike;
export declare function useUpdateProduct(options?: unknown): OrvalMutationLike;
`;

function checkForm(source: string): string[] {
  const file = join(widgetsDir, "form.tsx");
  return typecheck({ [file]: source, [join(virtualRoot, "domain-product.ts")]: formDomain }, [file]);
}

function checkPage(over: Readonly<Record<string, unknown>> = {}, widgets = widgetsStub): string[] {
  const ctx = { ...pageContext, ...over };
  const page = join(pageDir, "crud-page.tsx");
  const files = {
    [page]: render("crud-page.hbs", ctx),
    [join(pageDir, "page.blocks.tsx")]: render("page.blocks.hbs", ctx),
    [join(widgetsDir, "index.ts")]: widgets,
    [join(virtualRoot, "domain-product.ts")]: pageDomain,
  };
  return typecheck(files, [page]);
}

describe("the generated form after a save", () => {
  it("hands the page the id of the record a create answered with, and none after an edit", () => {
    const source = render("form.hbs", context);
    expect(source).toContain("readonly onSuccess?: (createdId?: string) => void;");
    expect(source).toContain('else createdId = createdRecordId(await create.mutateAsync({ data: body } as never), "productId");');
    expect(source).toContain("if (editing && props.productId) await update.mutateAsync(");
    expect(source).toContain("props.onSuccess?.(createdId);");
    expect(checkForm(source)).toEqual([]);
  });

  it("hands it the id where the entity is only created", () => {
    const source = render("form.hbs", { ...context, hasUpdate: false, hookUpdate: undefined, hookGet: undefined });
    expect(source).toContain('const createdId = createdRecordId(await create.mutateAsync({ data: body } as never), "productId");');
    expect(source).toContain("props.onSuccess?.(createdId);");
    expect(checkForm(source)).toEqual([]);
  });

  it("names no record where the contract has no create", () => {
    const source = render("form.hbs", { ...context, hookCreate: undefined });
    expect(source).not.toContain("createdRecordId");
    expect(source).toContain("props.onSuccess?.();");
    expect(checkForm(source)).toEqual([]);
  });

  // A server that compares the moment a save was built on reads it from the body: an edit sends back
  // the whole record of its read, the fields the form does not show and `updatedAt` among them.
  it("sends an edit as the record it was read as, with what was written laid over it", () => {
    expect(render("form.hbs", context)).toContain("const body = editing && row ? { ...row, ...written } : written;");
  });
});

describe("a generated page and its forms", () => {
  const TEMPLATES = ["crud-page.hbs", "tree-crud-page.hbs"];

  it.each(TEMPLATES)("opens the record it created, and its list when the create named none (%s)", (template) => {
    const source = render(template, pageContext);
    expect(source).toContain("onSuccess={(createdId?: string) => (createdId ? nav.showDetail(createdId) : nav.showList())}");
    expect(source).not.toContain("onSuccess={nav.showList}");
    // A saved edit still opens the record it edited.
    expect(source).toContain("onSuccess={() => nav.showDetail(id)}");
  });

  // `CrudPage` answers an address for a form it was handed none of with the list or the record.
  it.each(TEMPLATES)("hands over no form its reader may not use (%s)", (template) => {
    const source = render(template, pageContext);
    expect(source).toMatch(/renderNew=\{canCreate \? \(nav\) => <ProductForm .* : undefined\}/);
    expect(source).toMatch(/renderEdit=\{canEdit \? \(id, nav\) => \(\n\s+<ProductForm productId=\{id\} .*\n\s+\) : undefined\}/);
  });

  it("compiles, and against a form laid down before it handed over an id", () => {
    expect(checkPage()).toEqual([]);
    const before = widgetsStub.replace("readonly onSuccess?: (createdId?: string) => void;", "readonly onSuccess?: () => void;");
    expect(before).not.toBe(widgetsStub);
    expect(checkPage({}, before)).toEqual([]);
  });
});
