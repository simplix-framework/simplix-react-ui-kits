import { useState, type ReactNode } from "react";
import { getSiblings, TreeMoveDialog, TreeReorderDialog } from "@simplix-react/ui";
import { useTranslation } from "@simplix-react/i18n/react";

import { PACKAGE_NAMESPACE } from "./locales";
import type { RecordAction } from "./record-list-types";
import { orderUpdates } from "./record-list-view";

/** What {@link useRecordTreeMoves} reads. */
export interface RecordTreeMovesOptions<Row> {
  /** The roots of the tree the reader is looking at. */
  readonly rows: readonly Row[];
  readonly idField: keyof Row & string;
  readonly childrenField: keyof Row & string;
  /** The field that holds the key of a row's parent; a root holds none. */
  readonly parentField: keyof Row & string;
  /** The field that holds a row's place among its siblings. */
  readonly orderField?: string;
  readonly nameOf: (row: Row) => string;
  /**
   * Writes the new places of the rows under one parent, `null` for the roots; absent, no reorder is offered.
   * A write that failed is told by the application (its mutation's own handler): the dialog has closed by then and reads no answer.
   */
  readonly onReorder?: (updates: readonly Readonly<Record<string, unknown>>[], parentId: string | null) => unknown | Promise<unknown>;
  /** Moves a row under another parent, or to the root with `null`; absent, no move is offered. A failure is told as that of `onReorder` is. */
  readonly onMove?: (id: string, parentId: string | null) => unknown | Promise<unknown>;
  readonly labels: { readonly reorder: string; readonly move: string };
}

/** Waits for a write whose failure the application tells: the base library's dialogs read no answer, so a rejection would stand in the browser's log as handled by nobody. */
async function settled(write: unknown): Promise<void> {
  try {
    await write;
  } catch {
    // Told by the application.
  }
}

/**
 * The two ways a row of a tree changes its place: among its siblings, and under another parent.
 * Each is a row action that opens the base library's dialog over the tree as it is drawn.
 *
 * <p>A row with no sibling has no place to change, so its reorder is closed with the reason: the
 * dialog opened over one row and said only that there was nothing to reorder.
 *
 * @param options the tree, its fields and the writes
 * @returns the row actions to offer and the dialogs to draw beside the tree
 */
export function useRecordTreeMoves<Row>(options: RecordTreeMovesOptions<Row>): { readonly actions: RecordAction<Row>[]; readonly dialogs: ReactNode } {
  const { rows, idField, childrenField, parentField, orderField, nameOf, onReorder, onMove, labels } = options;
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [reordering, setReordering] = useState<{ readonly parentId: string | null } | null>(null);
  const [moving, setMoving] = useState<{ readonly id: string; readonly parentId: string | null } | null>(null);
  const parentOf = (row: Row): string | null => {
    const parent = row[parentField];
    return parent === null || parent === undefined || parent === "" ? null : String(parent);
  };
  const tree = { idField, childrenField };
  const siblings = reordering ? getSiblings([...rows], reordering.parentId, tree) : [];
  const actions: RecordAction<Row>[] = [
    ...(onReorder && orderField ? [{
            type: "reorder" as const,
            label: labels.reorder,
            disabled: (row: Row) => (getSiblings([...rows], parentOf(row), tree).length < 2 ? t("recordTree.reorderAlone") : undefined),
            onClick: (row: Row) => setReordering({ parentId: parentOf(row) }),
          }] : []),
    ...(onMove ? [{ type: "move" as const, label: labels.move, onClick: (row: Row) => setMoving({ id: String(row[idField]), parentId: parentOf(row) }) }] : []),
  ];
  const dialogs = (
    <>
      {reordering && onReorder && orderField ? (
        <TreeReorderDialog<Row>
          open
          onOpenChange={(open) => {
            if (!open) setReordering(null);
          }}
          parentId={reordering.parentId}
          siblings={siblings}
          config={{
            orderField: orderField as keyof Row & string,
            idField,
            onReorder: async (_parentId, items) => {
              // The places the siblings held are handed out again in the new sequence; a sequence
              // left as it was writes nothing.
              const updates = orderUpdates(siblings, items, idField, orderField as keyof Row & string);
              if (updates.length > 0) await settled(onReorder(updates, reordering.parentId));
              setReordering(null);
            },
          }}
          getDisplayName={nameOf}
        />
      ) : null}
      {moving && onMove ? (
        <TreeMoveDialog<Row>
          open
          onOpenChange={(open) => {
            if (!open) setMoving(null);
          }}
          treeData={[...rows]}
          currentItemId={moving.id}
          currentParentId={moving.parentId}
          config={{
            idField,
            parentIdField: parentField,
            getDisplayName: nameOf,
            onMove: async (id, parentId) => {
              await settled(onMove(id, parentId));
              setMoving(null);
            },
          }}
        />
      ) : null}
    </>
  );
  return { actions, dialogs };
}
