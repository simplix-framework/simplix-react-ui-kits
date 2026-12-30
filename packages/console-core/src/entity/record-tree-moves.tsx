import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { getSiblings, TreeMoveDialog, TreeReorderDialog } from "@simplix-react/ui";
import { useTranslation } from "@simplix-react/i18n/react";

import { useShowSavedRow } from "../shell/scroll-places";
import { PACKAGE_NAMESPACE } from "./locales";
import type { RecordAction } from "./record-list-types";
import { orderUpdates, settled } from "./record-list-view";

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
   * A failure is told by the application's handler of failed mutations, a refusal that names fields included: the dialog has closed by then and reads no answer.
   */
  readonly onReorder?: (updates: readonly Readonly<Record<string, unknown>>[], parentId: string | null) => unknown | Promise<unknown>;
  /** Moves a row under another parent, or to the root with `null`; absent, no move is offered. A failure is told as that of `onReorder` is, one of a read the write needs included. */
  readonly onMove?: (id: string, parentId: string | null) => unknown | Promise<unknown>;
  /** Reads the tree again after a write that failed: the row may stand elsewhere by now, or nowhere. */
  readonly onFailed?: () => void;
  readonly labels: { readonly reorder: string; readonly move: string };
}

/** No form stands behind the change of a row's place, so the application's handler tells a refusal that names fields too. */
const NO_FORM_META = { noForm: true } as const;

/**
 * The two ways a row of a tree changes its place: among its siblings, and under another parent.
 * Each is a row action that opens the base library's dialog over the tree as it is drawn.
 *
 * <p>A row that was moved is in sight under its new parent, which the tree unfolds.
 *
 * <p>A row with no sibling has no place to change, so its reorder is closed with the reason: the
 * dialog opened over one row and said only that there was nothing to reorder.
 *
 * @param options the tree, its fields and the writes
 * @returns the row actions to offer and the dialogs to draw beside the tree
 */
export function useRecordTreeMoves<Row>(options: RecordTreeMovesOptions<Row>): { readonly actions: RecordAction<Row>[]; readonly dialogs: ReactNode } {
  const { rows, idField, childrenField, parentField, orderField, nameOf, onReorder, onMove, onFailed, labels } = options;
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [reordering, setReordering] = useState<{ readonly parentId: string | null } | null>(null);
  const [moving, setMoving] = useState<{ readonly id: string; readonly parentId: string | null } | null>(null);
  // A mutation around the whole of a write: what the write reads first fails as the write itself does, and
  // the application's handler tells either. One the write's own mutation told already is told once.
  const { mutateAsync } = useMutation({ mutationFn: async (write: () => unknown) => ((await write()) as unknown) ?? null, meta: NO_FORM_META, onError: onFailed });
  const written = async (write: () => unknown): Promise<void> => {
    await settled(mutateAsync(write));
  };
  const showRow = useShowSavedRow();
  const parentOf = (row: Row): string | null => {
    const parent = row[parentField];
    return parent === null || parent === undefined || parent === "" ? null : String(parent);
  };
  const tree = { idField, childrenField };
  // The dialog starts anew with every other list it is given. The same rows read again in the same order are handed to it as
  // they were, or the order the reader has under way would be lost to the answer of an earlier write.
  const standing = reordering ? getSiblings([...rows], reordering.parentId, tree) : [];
  const [siblings, setSiblings] = useState(standing);
  const sequenceOf = (some: readonly Row[]) => some.map((row) => String(row[idField])).join("\n");
  if (sequenceOf(standing) !== sequenceOf(siblings)) setSiblings(standing);
  const actions: RecordAction<Row>[] = [
    ...(onReorder && orderField ? [{
            type: "reorder" as const,
            label: labels.reorder,
            disabled: (row: Row) => (getSiblings([...rows], parentOf(row), tree).length < 2 ? t("recordTree.reorderAlone") : undefined),
            onClick: (row: Row) => setReordering({ parentId: parentOf(row) }),
          }] : []),
    ...(onMove ? [{ type: "move" as const, label: labels.move, onClick: (row: Row) => setMoving({ id: String(row[idField]), parentId: parentOf(row) }) }] : []),
  ];
  // Each dialog closes itself as it is pressed. Closed by the answer of its write, it would take along the one the reader
  // opened meanwhile.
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
              if (updates.length > 0) await written(() => onReorder(updates, reordering.parentId));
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
              // Said ahead of the write, whose answer may wait until the tree was read again: the row is unfolded as it
              // comes to stand under its new parent then, and the focus goes back to the button that opened the dialog.
              showRow(id);
              await written(() => onMove(id, parentId));
            },
          }}
        />
      ) : null}
    </>
  );
  return { actions, dialogs };
}
