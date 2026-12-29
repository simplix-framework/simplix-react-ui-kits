import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { render, typecheck, virtualRoot } from "./template-typecheck";

/**
 * An entity whose records stand under one another is generated as a tree: the widget, its form and
 * its page compile together against the kit's own sources, and the page offers each way a row
 * changes its place only where the contract has the operation for it.
 */

const fields = [
  { name: "name", contractKind: "text" },
  { name: "code", contractKind: "text" },
  { name: "headcount", contractKind: "number" },
];

/** The context the CLI hands the tree templates for an entity with every operation. */
const context = {
  entity: "unit",
  EntityPascal: "Unit",
  entityKebab: "unit",
  entityPath: "/api/v1/unit",
  packageName: "@test/domain-product",
  moduleNamespace: "mymod",
  rowIdField: "unitId",
  displayNameField: "name",
  displayNameFields: ["name"],
  nameContractFields: [{ name: "name", contractKind: "text" }],
  hookTree: "useGetUnitTree",
  hookGet: "useGetUnit",
  hookGetForEdit: "useGetUnitForEdit",
  fetchGetForEdit: "getUnitForEdit",
  hookCreate: "useCreateUnit",
  hookUpdate: "useUpdateUnit",
  hookDelete: "useDeleteUnit",
  hookOrder: "useOrderUnit",
  accessCreate: "createUnitAccess",
  accessUpdate: "updateUnitAccess",
  accessDelete: "deleteUnitAccess",
  accessOrder: "orderUnitAccess",
  updatePathParam: "unitId",
  updateMutationKey: "unitId",
  deletePathParam: "unitId",
  listRowType: "UnitRowDTO",
  treeRowType: "UnitRowDTO",
  treeTakesParams: true,
  treeParentIdField: "parentUnitId",
  treeSortOrderField: "sortOrder",
  hasTree: true,
  hasList: true,
  hasDetail: true,
  hasForm: true,
  hasCreate: true,
  hasUpdate: true,
  hasDelete: true,
  fields,
  detailFields: fields,
  listFields: fields,
  formFields: [...fields, { name: "parentUnitId", contractKind: "text" }],
  formPickers: [],
  holders: [],
};

const widgetsDir = join(virtualRoot, "modules", "mymod", "src", "widgets", "unit");
const pageDir = join(virtualRoot, "modules", "mymod", "src", "pages", "unit");

const domainStub = `
import type { OrvalMutationLike } from "@simplix-react/ui";
import type { useAllowed } from "@simplix-react-ui-kits/console-clarity/entity";

type Rule = Parameters<typeof useAllowed>[0];
export interface UnitRowDTO { readonly unitId: string; readonly name?: string; readonly code?: string; readonly headcount?: number; readonly parentUnitId?: string; readonly sortOrder?: number; readonly children?: UnitRowDTO[] }
export interface UnitDetail { readonly unitId: string; readonly name?: string; readonly createdAt?: string; readonly updatedAt?: string }
export declare function useGetUnitTree(params?: { fullTree?: boolean }, options?: unknown): { readonly data?: UnitRowDTO[]; readonly isLoading: boolean; readonly isError: boolean; readonly refetch: () => Promise<unknown> };
export declare function useGetUnit(id: string, options?: unknown): { readonly data?: UnitDetail; readonly isLoading: boolean; readonly isError: boolean };
export declare function useGetUnitForEdit(id: string, options?: unknown): { readonly data?: UnitDetail; readonly isLoading: boolean };
export declare function getUnitForEdit(id: string): Promise<UnitDetail>;
export declare function useCreateUnit(options?: unknown): OrvalMutationLike;
export declare function useUpdateUnit(options?: unknown): OrvalMutationLike;
export declare function useDeleteUnit(options?: unknown): OrvalMutationLike;
export declare function useOrderUnit(options?: unknown): OrvalMutationLike;
export declare const createUnitAccess: Rule;
export declare const updateUnitAccess: Rule;
export declare const deleteUnitAccess: Rule;
export declare const orderUnitAccess: Rule;
`;

function screen(over: Readonly<Record<string, unknown>> = {}): { readonly files: Record<string, string>; readonly page: string; readonly tree: string } {
  const ctx = { ...context, ...over };
  const page = render("tree-crud-page.hbs", ctx);
  const tree = render("tree.hbs", ctx);
  return {
    page,
    tree,
    files: {
      [join(pageDir, "crud-page.tsx")]: page,
      [join(pageDir, "page.blocks.tsx")]: render("page.blocks.hbs", ctx),
      [join(widgetsDir, "tree.tsx")]: tree,
      [join(widgetsDir, "form.tsx")]: render("form.hbs", ctx),
      [join(widgetsDir, "detail.tsx")]: render("detail.hbs", ctx),
      [join(widgetsDir, "index.ts")]: render("feature-index.hbs", ctx),
      [join(virtualRoot, "domain-product.ts")]: domainStub,
    },
  };
}

function check(over: Readonly<Record<string, unknown>> = {}): string[] {
  return typecheck(screen(over).files, [join(pageDir, "crud-page.tsx")]);
}

describe("the generated tree screen as a whole", () => {
  it("type-checks with every operation: the tree, its form, its record and its page", () => {
    expect(check()).toEqual([]);
  });

  it("type-checks where the order operation takes the parent whose rows it orders", () => {
    expect(check({ treeOrderParentParam: "parentId" })).toEqual([]);
  });

  it("type-checks for an entity that is only read", () => {
    expect(check({ hasCreate: false, hasUpdate: false, hasDelete: false, hasForm: false, hookCreate: undefined, hookUpdate: undefined, hookDelete: undefined, hookOrder: undefined, fetchGetForEdit: undefined })).toEqual([]);
  });

  it("type-checks where the tree read takes no parameters of its own", () => {
    const stub = domainStub.replace("useGetUnitTree(params?: { fullTree?: boolean }, options?: unknown)", "useGetUnitTree(options?: unknown)");
    const { files } = screen({ treeTakesParams: false });
    expect(typecheck({ ...files, [join(virtualRoot, "domain-product.ts")]: stub }, [join(pageDir, "crud-page.tsx")])).toEqual([]);
  });
});

describe("tree.hbs", () => {
  it("states the parameters of the tree read where the endpoint takes any, and none where it takes none", () => {
    expect(screen().tree).toContain("useGetUnitTree(TREE_PARAMS, { query: { meta: RECORD_READ_META } })");
    const bare = screen({ treeTakesParams: false }).tree;
    expect(bare).not.toContain("TREE_PARAMS");
    expect(bare).toContain("useGetUnitTree({ query: { meta: RECORD_READ_META } })");
  });

  // The page's notice stood over an empty tree that said there were no records, and could be closed.
  it("says a failed read in the tree's own place, with the retry, and leaves the page no notice of it", () => {
    const { tree, page } = screen();
    expect(tree).toContain("isLoading, isError, retry: () => void refetch() };");
    expect(tree).toContain("failure={tree.isError ? { onRetry: tree.retry } : undefined}");
    expect(page).not.toContain("tree-read-failed");
    expect(page).toContain("notices={blocks.notices?.(tree)}");
  });

  it("exports the tree and its columns through the entity's index, and no list", () => {
    const index = render("feature-index.hbs", context);
    expect(index).toContain('export { UnitTree, useUnitColumns, useUnitTree } from "./tree";');
    expect(index).not.toContain("./list");
  });
});

describe("tree-crud-page.hbs row verbs", () => {
  it("offers a record under a row, a row's place and a row's parent where the contract has the operations", () => {
    const { page } = screen();
    expect(page).toContain('type: "add-child" as const');
    expect(page).toContain("onReorder: canOrder ? (updates) => order.mutateAsync({ data: updates as never }) : undefined,");
    expect(page).toContain("const record = storedRecord(await getUnitForEdit(id));");
    expect(page).toContain("data: { ...record, parentUnitId: parent }");
    expect(page).toContain("{moves.dialogs}");
    expect(page).toContain("onFailed: invalidate,");
  });

  it("writes an order with the parent whose rows it orders, where the operation takes it", () => {
    const { page } = screen({ treeOrderParentParam: "parentId" });
    expect(page).toContain("onReorder: canOrder ? (updates, parent) => order.mutateAsync({ data: updates as never, params: parent ? { parentId: parent } : undefined }) : undefined,");
  });

  it("offers no reorder for an entity without an order operation", () => {
    const { page } = screen({ hookOrder: undefined, accessOrder: undefined });
    expect(page).not.toContain("onReorder");
    expect(page).not.toContain("canOrder");
    expect(page).toContain("onMove: canEdit");
  });

  it("offers no move and no reorder for an entity nothing updates or orders", () => {
    const { page } = screen({ hasUpdate: false, hookUpdate: undefined, hookOrder: undefined, accessOrder: undefined, fetchGetForEdit: undefined });
    expect(page).not.toContain("useRecordTreeMoves");
    expect(page).not.toContain("moves.");
  });

  it("opens the new form under the row it was asked from, and at the root from the header", () => {
    const { page } = screen();
    expect(page).toContain("setParentId(String(row.unitId));");
    expect(page).toContain("setParentId(undefined);");
    expect(page).toContain('<UnitForm key={parentId ?? "root"} parentId={parentId}');
  });

  it("carries nothing of a paged list: no address filters, no figures, no time range", () => {
    const { page } = screen();
    for (const absent of ["useUnitList", "search.filters", "tileFilters", "timeRange", "figures"]) expect(page, absent).not.toContain(absent);
  });
});

describe("form.hbs for a tree", () => {
  it("opens a new record with the parent it was added under", () => {
    const form = render("form.hbs", context);
    expect(form).toContain("readonly parentId?: string;");
    expect(form).toContain("const under: Readonly<Record<string, unknown>> | undefined = !editing && props.parentId ? { parentUnitId: props.parentId } : undefined;");
    // Only the parent is seeded, so every other field of a new record opens at its default.
    expect(form).toContain('contract.formField(field, field.name === "parentUnitId" ? (row ?? under) : row)');
    expect(form).toContain("const row = record as Readonly<Record<string, unknown>> | undefined;");
  });

  it("takes no parent for an entity that is no tree", () => {
    expect(render("form.hbs", { ...context, hasTree: false })).not.toContain("parentId");
  });

  it("reads a picker's stored key from the seed for a tree, and renders the line of every other form unchanged", () => {
    const pickers = { formPickers: [{ field: "ownerId", hook: "useOwnerSearch" }], formPickerImports: [{ hooks: "useOwnerSearch", from: "@test/member-widgets" }] };
    expect(render("form.hbs", { ...context, ...pickers })).toContain('const ownerIdSearch = useOwnerSearch(typeof (row ?? under)?.ownerId === "string" ? String((row ?? under)?.ownerId) : "");');
    const plain = render("form.hbs", { ...context, ...pickers, hasTree: false });
    expect(plain).toContain('const ownerIdSearch = useOwnerSearch(typeof row?.ownerId === "string" ? row.ownerId : "");');
    expect(plain).toContain("const generated: RecordFormField[] = UnitFormFields.map((field) => contract.formField(field, row));");
    expect(plain).not.toContain("under");
  });
});
