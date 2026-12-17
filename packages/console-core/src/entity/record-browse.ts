import type { RecordTreeChoice } from "./record-tree-choice";

/**
 * One record a browse dialog lists: what it is called, what tells it apart, and the scopes of the
 * tree it belongs to. A staff member is a row whose detail is the position and whose scopes are the
 * organizations, the department first.
 */
export interface RecordBrowseRow {
  readonly value: string;
  readonly label: string;
  /** Drawn beside the label, in the muted tone: a position, a code. */
  readonly detail?: string;
  /** Drawn under the label: a contact, the channels a notice reaches. */
  readonly note?: string;
  /** The tree nodes the row belongs to, the one it is known by first. */
  readonly scopes: readonly string[];
  /** Why the row cannot be chosen; left out, it can. */
  readonly disabled?: string;
}

/** What a browse dialog asks of its rows: the scope chosen on the tree and the text typed. */
export interface RecordBrowseRequest {
  /** The tree node chosen, or undefined for every scope. */
  readonly scope: string | undefined;
  /** The text typed, trimmed. */
  readonly query: string;
}

/** The rows of one request, as the dialog draws them. */
export interface RecordBrowseRows {
  readonly rows: readonly RecordBrowseRow[];
  readonly loading: boolean;
  /** More rows match than were read: the dialog offers to read them. */
  readonly hasMore?: boolean;
  readonly onMore?: () => void;
  /**
   * How many rows the typed text matches over every scope, asked only while the chosen scope holds
   * none: the dialog then offers to look in every scope. Undefined while it is not known.
   */
  readonly outside?: number;
}

/**
 * Lets a picker of records that belong to a tree open a dialog that lists them by the node chosen
 * on the tree: the staff of an organization and the organizations under it, picked by name.
 */
export interface RecordBrowse {
  /** The button beside the field that opens the dialog. Left out, the kit's 「목록에서 찾기」. */
  readonly label?: string;
  /** The dialog's title. Left out, the field's label. */
  readonly title?: string;
  /** What a node of the tree is called (「조직」): the heading of the tree and its phone step. */
  readonly scopeLabel?: string;
  /** The tree. */
  readonly scopes: readonly RecordTreeChoice[];
  readonly scopesLoading?: boolean;
  /**
   * The node the dialog opens on, given the values already chosen. Left out, or answering
   * undefined, it opens on every scope.
   */
  readonly initialScope?: (values: readonly string[]) => string | undefined;
  /** The rows of a request; a hook, called while the dialog is open. */
  readonly useRows: (request: RecordBrowseRequest) => RecordBrowseRows;
  /** How many values a multiple choice may hold. */
  readonly limit?: number;
}

/** A node of the tree with the path of nodes above it. */
interface IndexedNode {
  readonly node: RecordTreeChoice;
  readonly ancestors: readonly string[];
}

/** The nodes of a tree by value, each with the values of the nodes above it, root first. */
export function indexScopes(nodes: readonly RecordTreeChoice[]): ReadonlyMap<string, IndexedNode> {
  const index = new Map<string, IndexedNode>();
  const walk = (level: readonly RecordTreeChoice[], ancestors: readonly string[]) => {
    for (const node of level) {
      index.set(node.value, { node, ancestors });
      if (node.children) walk(node.children, [...ancestors, node.value]);
    }
  };
  walk(nodes, []);
  return index;
}

/**
 * Whether a node is the scope or lies under it. Every node lies under no scope (undefined), and a
 * node the tree does not hold lies under none but that.
 */
export function withinScope(index: ReadonlyMap<string, IndexedNode>, node: string, scope: string | undefined): boolean {
  if (scope === undefined) return true;
  if (node === scope) return true;
  return index.get(node)?.ancestors.includes(scope) ?? false;
}

/**
 * The scopes a row is named by while a scope is chosen: those within the chosen scope first, then the
 * rest, each group in the row's own order, the names the tree gives them. A scope the tree does not
 * hold is left out, since nobody could choose it.
 *
 * @param index the tree, indexed
 * @param scopes the row's scopes, the one it is known by first
 * @param scope the scope chosen on the tree, undefined for every scope
 */
export function orderedScopeNames(index: ReadonlyMap<string, IndexedNode>, scopes: readonly string[], scope: string | undefined): string[] {
  const known = scopes.filter((value) => index.has(value));
  const inside = known.filter((value) => withinScope(index, value, scope));
  const outside = known.filter((value) => !withinScope(index, value, scope));
  return [...inside, ...outside].map((value) => index.get(value)!.node.chosenLabel ?? index.get(value)!.node.label);
}

/**
 * The rows of a list held whole that the request matches: within the chosen scope (a row of any of
 * its scopes), with the typed text in the label or the detail, case ignored. While the scope holds
 * none and text was typed, `outside` counts the rows the text matches over every scope.
 *
 * @param rows every row
 * @param index the tree, indexed
 * @param request the chosen scope and the typed text
 */
export function localBrowseRows(rows: readonly RecordBrowseRow[], index: ReadonlyMap<string, IndexedNode>, request: RecordBrowseRequest): { rows: RecordBrowseRow[]; outside: number | undefined } {
  const needle = request.query.trim().toLowerCase();
  const typed = (row: RecordBrowseRow) => needle === "" || row.label.toLowerCase().includes(needle) || (row.detail ?? "").toLowerCase().includes(needle);
  const scoped = (row: RecordBrowseRow) => request.scope === undefined || row.scopes.some((value) => withinScope(index, value, request.scope));
  const matched = rows.filter((row) => scoped(row) && typed(row));
  const outside = matched.length === 0 && needle !== "" && request.scope !== undefined ? rows.filter(typed).length : undefined;
  return { rows: matched, outside };
}

/**
 * The nodes to open so a chosen node shows: the nodes above it. A node the tree does not hold opens
 * none.
 */
export function scopePath(index: ReadonlyMap<string, IndexedNode>, scope: string | undefined): readonly string[] {
  if (scope === undefined) return [];
  return index.get(scope)?.ancestors ?? [];
}

/**
 * The values a multiple choice holds after a row is pressed: added at the end, or taken out. A row
 * past the limit is not added.
 */
export function toggledValues(values: readonly string[], value: string, limit: number | undefined): readonly string[] {
  if (values.includes(value)) return values.filter((other) => other !== value);
  if (limit !== undefined && values.length >= limit) return values;
  return [...values, value];
}
