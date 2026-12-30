import { useMemo, useState, type ReactNode } from "react";
import { ChipFilter, CrudTree, EmptyState, QueryFallback, useFilterBarState, type RowActionDef } from "@simplix-react/ui";

import { KeptReadNotice } from "../notice/kept-read-notice";
import { useConsoleOnAPhone } from "../shell/phone-window";
import { useRowInSight } from "../shell/scroll-places";
import { toRowAction, type RecordAction, type RecordColumn } from "./record-list";
import { rowNameOf } from "./record-list-view";
import { RecordValueView } from "./record-value";

/**
 * The tree's features. Every one is on; a screen turns one off by naming it, so no tree goes
 * without search, the chip row, the expand control or its row actions by accident.
 */
export interface RecordTreeFeatures {
  readonly search?: boolean;
  readonly chips?: boolean;
  readonly expand?: boolean;
  readonly rowActions?: boolean;
  readonly count?: boolean;
}

/** Props for {@link RecordTree}. */
export interface RecordTreeProps<Row> {
  /** The roots; each row carries its children under `childrenField`. */
  readonly rows: readonly Row[];
  readonly columns: readonly RecordColumn<Row>[];
  readonly idField: keyof Row & string;
  readonly childrenField: keyof Row & string;
  readonly activeRowId?: string | null;
  readonly onRowClick?: (row: Row) => void;
  /** The fields the search box looks in. */
  readonly searchFields?: readonly (keyof Row & string)[];
  /**
   * The application's own rule for a typed word, beside `searchFields` or in their place: a row is kept when every
   * word typed is found by one of the two. The fields are compared by the letters as they are typed, in either case;
   * a rule that reads a half-typed syllable or a wide digit is the application's.
   */
  readonly searchPredicate?: (row: Row, word: string) => boolean;
  readonly searchPlaceholder?: string;
  /** A chip row; a node stays when it or anything beneath it matches a lit chip. */
  readonly chips?: {
    readonly options: readonly { readonly value: string; readonly label: string; readonly match: (row: Row) => boolean }[];
  };
  readonly actions?: readonly RecordAction<Row>[];
  /** The count beside the toolbar, as a sentence (a tree counts more than its rows). */
  readonly count?: string;
  /**
   * How deep the tree opens. The row of a record is in sight as well, however deep it stands: once the record is opened
   * beside the tree, once one that took the tree's place is closed, and once it was made or moved. A row the reader
   * folds after that stays folded, and so does every other.
   */
  readonly initialExpandedDepth?: number;
  /**
   * What names this tree among the lists of the product. The tree of a page that has one stands as the reader left
   * it, with the rows they had unfolded and the words they had searched for, once they come back to it: from another
   * screen, or from a record that took its place on a phone. It is kept where the product keeps the places of its
   * lists (`ListPlaceProvider`). Leave it out for a tree inside a record.
   */
  readonly viewKey?: string;
  readonly features?: RecordTreeFeatures;
  readonly leading?: ReactNode;
  /** Whether the rows are still being read: the table says so instead of drawing an empty tree. */
  readonly isLoading?: boolean;
  /**
   * Set while the read of the rows failed. With no row read, the tree's place says that they could not
   * be loaded and offers to read again (`onRetry`, usually the query's `refetch`): an empty tree would
   * say that there are none. Rows of an earlier answer stay drawn, under one line that says that they
   * were not refreshed, and as of when they stand where `at` (the query's `dataUpdatedAt`) says it.
   */
  readonly failure?: { readonly onRetry: () => unknown; readonly at?: number };
  /** What a tree with no row says, once the read has answered. */
  readonly empty?: { readonly title: string; readonly description?: string };
}

const CHIP_FIELD = "recordTree.chip";

function pruned<Row>(rows: readonly Row[], childrenField: keyof Row & string, keep: (row: Row) => boolean): Row[] {
  const out: Row[] = [];
  for (const row of rows) {
    const children = pruned(((row as Record<string, unknown>)[childrenField] as Row[] | undefined) ?? [], childrenField, keep);
    if (keep(row) || children.length > 0) out.push({ ...row, [childrenField]: children });
  }
  return out;
}

/**
 * A tree of records: the organization tree a console draws, with search, a chip row, the
 * expand control, the count and row actions. On a phone the actions of a row stand in one 「⋯」 menu.
 */
export function RecordTree<Row>({
  rows,
  columns,
  idField,
  childrenField,
  activeRowId,
  onRowClick,
  searchFields,
  searchPredicate,
  searchPlaceholder,
  chips,
  actions = [],
  count,
  initialExpandedDepth = 2,
  viewKey,
  features = {},
  leading,
  isLoading,
  failure,
  empty,
}: RecordTreeProps<Row>) {
  const on = (feature: keyof RecordTreeFeatures) => features[feature] !== false;
  const [openedAt] = useState(activeRowId);
  const inSight = useRowInSight(activeRowId);
  const onAPhone = useConsoleOnAPhone();
  const chipState = useFilterBarState();
  const lit = (chipState.committedValues[CHIP_FIELD] as string[] | undefined) ?? [];
  const shown = useMemo(() => {
    if (!on("chips") || !chips || lit.length === 0) return [...rows];
    const matchers = chips.options.filter((option) => lit.includes(option.value)).map((option) => option.match);
    return pruned(rows, childrenField, (row) => matchers.some((match) => match(row)));
    // `on` reads the features prop, which the dependency list carries.
  }, [rows, chips, lit.join("|"), childrenField, features.chips]);

  const rowActions: RowActionDef<Row>[] = on("rowActions") ? actions.map(toRowAction) : [];

  const chipRow =
    on("chips") && chips ? (
      <ChipFilter
        field={CHIP_FIELD}
        state={chipState}
        options={chips.options.map(({ value, label }) => ({ value, label }))}
      />
    ) : null;

  if (failure && rows.length === 0 && !isLoading)
    return (
      <CrudTree placeKey={viewKey}>
        <CrudTree.TableCard fill>
          <QueryFallback isLoading={false} isError onRetry={failure.onRetry} />
        </CrudTree.TableCard>
      </CrudTree>
    );

  // A tree with no record says so in the table's own card: column heads over nothing, with the sentence in a card of its
  // own under them, read as two parts of which one had failed to fill.
  const nothing = empty && rows.length === 0 && !isLoading ? empty : undefined;

  return (
    <CrudTree placeKey={viewKey}>
      <CrudTree.Toolbar
        count={on("count") ? count : undefined}
        leading={
          leading || chipRow ? (
            <>
              {leading}
              {chipRow}
            </>
          ) : undefined
        }
      >
        {on("search") ? <CrudTree.Search placeholder={searchPlaceholder} /> : null}
        {on("expand") ? <CrudTree.ExpandToggle /> : null}
      </CrudTree.Toolbar>
      <KeptReadNotice read={failure && rows.length > 0 && !isLoading ? { at: failure.at, retry: failure.onRetry } : undefined} />
      <CrudTree.TableCard fill>
        {nothing ? (
          <EmptyState title={nothing.title} description={nothing.description} className="!border-0" />
        ) : (
          <CrudTree.Table<Row>
            data={shown}
            isLoading={isLoading}
            tree={{ idField, childrenField, initialExpandedDepth, initialRevealedId: openedAt, revealedId: inSight }}
            searchFields={searchFields ? [...searchFields] : undefined}
            searchPredicate={searchPredicate}
            density="compact"
            activeRowId={activeRowId ?? null}
            onRowClick={onRowClick}
            rowName={(row: Row) => rowNameOf(columns, row)}
            actions={rowActions.length > 0 ? rowActions : undefined}
            folded={onAPhone}
          >
            {columns.map((column) => (
              <CrudTree.Column<Row> key={column.key} field={column.field} header={column.header} width={column.width} minWidth={column.width}>
                {column.value ? ({ row }) => <RecordValueView value={column.value?.(row)} /> : undefined}
              </CrudTree.Column>
            ))}
          </CrudTree.Table>
        )}
      </CrudTree.TableCard>
    </CrudTree>
  );
}
