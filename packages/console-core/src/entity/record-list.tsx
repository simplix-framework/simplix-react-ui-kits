import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "lucide-react";
import { useGroupedFigure, useTranslation } from "@simplix-react/i18n/react";
import {
  Button,
  CrudList,
  EmptyState,
  TableCardFrameContext,
  useTableCardFrame,
  Flex,
  Grid,
  Stack,
  Text,
  ListTotalBadge,
  SearchOperator,
  filtersOutsideForced,
  useCrudList,
  useRowSelection,
  type FilterDef,
  type ListHook,
  type RowActionDef,
} from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";
import { BulkActionBar } from "@simplix-react/ui/interaction";

import { useConsoleChips } from "../identity/console-product";
import { useReflowFlip } from "../layout/use-reflow-flip";
import { PACKAGE_NAMESPACE } from "./locales";
import { recordChipDotStyle, recordListHintedSearchStyle, recordListStyle, recordListToolbarStyle } from "./record-list.style";
import { CARD_LINES_GRID, CARD_LINE_WIDE_VALUE, cardLayout, isBadge, isEmpty, keptColumns, packedLines, wideColumns } from "./record-card";
import { RecordValueView } from "./record-value";
import { CardModeAware, RecordListSortMenu, sortChoicesOf } from "./record-list-sort";
import { enumValueOf } from "./record-contract";
import { missingTileFacets, useTileFacets } from "./tile-facets";
import { namingColumnKeys, tableColumnsOf } from "./column-priority";
import { quickSearchIconStyle } from "./list-quick-search.style";
import { useRememberedView } from "./list-view-memory";
import { KeptReadNotice } from "../notice/kept-read-notice";
import { keptRowsOf, ListStatus, useListWait } from "./list-wait";
import {
  ACTION_CELL_INSET,
  ACTION_WIDTH,
  actionLabelFor,
  actionsNeedLabels,
  announceOutcome,
  labelledActionWidth,
  toRowAction,
} from "./record-list-actions";
import type { RecordBulkAction, RecordListFeatures, RecordListProps } from "./record-list-types";
import {
  cellIn,
  cellOf,
  countedChips,
  derivedViewKey,
  filterDef,
  isNarrowed,
  offersViewSwitch,
  openingView,
  orderUpdates,
  settled,
  rowNameOf,
  splitCardColumns,
  tableWidth,
  valueOf,
} from "./record-list-view";

/** Set by a record's tabs, so a list inside one is drawn as part of the record rather than as a card of its own. */
export const RecordListNestingContext = createContext(false);

const DEFAULT_PAGE_SIZE = 20;

/** The toolbar controls that move between rows when the list folds its toolbar. */
const TOOLBAR_ITEMS =
  "[data-part=list-total-badge], [data-flip-key=search], [data-slot=crud-filter-bar-trigger], [data-slot=crud-filter-bar-columns-button]";

/**
 * A list of records with everything a console list has: a filter bar with search, filters, a chip
 * row and the count; sortable headers; group headings; row actions; an empty state; and paging.
 *
 * <p>The list part of {@link CrudPage}. A screen declares the rows and what each column, filter and
 * action is; how each feature behaves is the kit's, processed in memory over the rows by the
 * framework's client-mode list, so a feature is never drawn by hand for one screen.
 */
const NO_ROWS: readonly never[] = [];

/** The marked row of a list, drawn as a table row or as a card. */
const ACTIVE_ROW = '[data-part-active="true"], [data-slot="crud-card"][data-active="true"]';

/** What stands for the error of a read a screen made itself, of which the list is told that it failed and no more. */
const ROWS_UNREAD = new Error("The rows could not be read");

export function RecordList<Row>({
  rows = NO_ROWS,
  rowsLoading = false,
  rowsFailure,
  list: serverList,
  columns,
  rowId,
  activeRowId,
  onRowClick,
  filters = [],
  chips,
  groupBy,
  actions = [],
  searchPlaceholder,
  pageSize = DEFAULT_PAGE_SIZE,
  empty,
  filteredEmpty,
  features = {},
  narrowing,
  cardBreakpoint,
  presentation = "table",
  viewToggle: viewToggleAsked = false,
  viewKey,
  cardTitle,
  bulkActions,
  keyboard = false,
  reorder,
  more,
}: RecordListProps<Row>) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const { t: tUi } = useTranslation("simplix/ui");
  // A chip states its count as the list states its own beside it: grouped in the language the screen is read in.
  const grouped = useGroupedFigure();
  // A product that tones its chips dots each one in the tone its value's badge takes in the column
  // over the same field; a chip row over a field no column draws stays plain.
  const chipTones =
    useConsoleChips() === "tone" && chips ? columns.find((column) => column.key === chips.field || column.field === chips.field)?.tones : undefined;
  const nested = useContext(RecordListNestingContext);
  const inheritedFrame = useTableCardFrame();
  // Own one surface while retaining a containing card's height and scroll constraints.
  const listFrame = useMemo(() => ({ ...inheritedFrame, framed: true }), [inheritedFrame]);
  // When the list narrows past the toolbar's fold (or widens back), the count, the search and the
  // filter controls glide to their new rows instead of jumping.
  const rootRef = useRef<HTMLDivElement>(null);
  useReflowFlip(rootRef, TOOLBAR_ITEMS, []);
  // A cursor window states no total, so neither the count nor the pager has anything true to say.
  const on = (feature: keyof RecordListFeatures) =>
    more !== undefined && (feature === "count" || feature === "pagination") ? false : features[feature] !== false;
  const { onRetry: readRows, at: rowsReadAt } = rowsFailure ?? {};
  const useRows = useMemo<ListHook<Row>>(
    () => () => ({ data: [...rows], total: rows.length, isLoading: rowsLoading, error: readRows ? ROWS_UNREAD : null, refetch: readRows, answeredAt: rowsReadAt }),
    [rows, rowsLoading, readRows, rowsReadAt],
  );
  const clientList = useCrudList(useRows, { stateMode: "client", filterMode: "immediate", defaultPageSize: more ? Number.MAX_SAFE_INTEGER : pageSize });
  const list = serverList ?? clientList;
  // A record opened from elsewhere (a notice, a link) marks its row wherever it stands in the page, which may be far
  // below what is in sight. It is brought into sight once, when it is first drawn: a row pressed in the list stands there already.
  const broughtFor = useRef<string | null>(null);
  useEffect(() => {
    if (!activeRowId) broughtFor.current = null;
    if (!activeRowId || broughtFor.current === activeRowId) return;
    const row = rootRef.current?.querySelector<HTMLElement>(ACTIVE_ROW);
    if (!row) return;
    broughtFor.current = activeRowId;
    row.scrollIntoView?.({ block: "nearest" });
  }, [activeRowId, list.data]);
  const [arranging, setArranging] = useState(false);
  const arrange = (on: boolean) => {
    setArranging(on);
    if (on && reorder) list.sort.setSort(reorder.orderField, "asc");
  };
  const arranged = arranging && reorder !== undefined;
  // Cards have no header row to press, so while the rows are drawn as cards the toolbar offers the
  // sort the headers would; it draws nothing over the table, and nothing while the rows are arranged
  // by hand, which holds them in their stored order.
  const sortChoices = useMemo(() => sortChoicesOf(columns), [columns]);
  const sortMenu = on("sort") && !arranged && sortChoices.length > 0 ? <RecordListSortMenu choices={sortChoices} sort={list.sort} /> : null;
  const arrangeControl = reorder ? (
    <Button size="sm" variant={arranged ? "default" : "outline"} aria-pressed={arranged} onClick={() => arrange(!arranged)}>
      {arranged ? t("recordList.reorderDone") : t("recordList.reorder")}
    </Button>
  ) : null;

  const counted = features.count === "filtered" ? isNarrowed(list, rows.length, serverList !== undefined) : on("count");
  // The total is drawn as unknown until the read has answered, by the badge and the pager alike.
  const { reading, total, totalPages } = useListWait(list);

  const rowActions: RowActionDef<Row>[] = on("rowActions") ? actions.map(toRowAction) : [];

  const labelled = rowActions.length > 0 && actionsNeedLabels(actions);
  // A label read from the row is as wide as the widest one the rows hold.
  const widestLabels = actions.map((action) => (typeof action.label === "string" ? action.label : rows.map((row) => actionLabelFor(action, row)).sort((a, b) => b.length - a.length)[0] ?? ""));
  const actionCell = rowActions.length === 0 ? 0 : labelled ? labelledActionWidth(widestLabels) : rowActions.length * ACTION_WIDTH + ACTION_CELL_INSET;

  // The table's columns: the leading one and the one the rows are sorted by never drop for want of
  // width, the rest drop from the end, the contract's leading block last. The card keeps the declared
  // columns, which it places by shape.
  const sortedBy = on("sort") ? list.sort.field : null;
  const tableColumns = useMemo(() => tableColumnsOf(columns, sortedBy), [columns, sortedBy]);
  /** The name the table knows a column by: its field, or its key where it has none. */
  const drawnKeyOf = (key: string | undefined) => {
    const target = tableColumns.find((column) => column.key === key);
    return target?.field ?? target?.key;
  };
  // A fixed column whose rows draw badges draws them whole: the width is a floor a longer label
  // widens, never a box that cuts the badge (the table then drops a tier or scrolls sideways).
  const wholeColumns = useMemo(
    () => new Set(columns.filter((column) => column.width !== undefined && list.data.some((row) => isBadge(valueOf(column, row)))).map((column) => column.key)),
    [columns, list.data],
  );
  const { title: titleColumn, lines: lineColumns } = splitCardColumns(columns, cardTitle);
  // A list drawn as cards always offers the switch to the table; the choice is kept under the key the
  // screen names, else under one derived from the columns.
  const viewToggle = offersViewSwitch(presentation, viewToggleAsked);
  // The view the list opens in: the presentation, unless the reader's saved choice replaces it where
  // the switch is offered. A list with no switch never reads a saved view.
  const listKey = viewKey ?? derivedViewKey(columns);
  const remembered = useRememberedView(viewToggle ? listKey : undefined);
  const openView = openingView(presentation, viewToggle, remembered.saved);
  const naming = useMemo(() => namingColumnKeys(columns), [columns]);
  // Decided over the page's rows, so a label holds the same cell on every card.
  const wideCards = wideColumns(
    lineColumns.map((column) => column.key),
    list.data,
    (key, row) => {
      const column = lineColumns.find((one) => one.key === key);
      return column ? valueOf(column, row) : null;
    },
  );
  // A labelled column some card fills keeps its cell on every card, and one that asks (`cardKeep`) keeps it whoever fills it.
  const alwaysKept = lineColumns.filter((column) => column.cardKeep === true && column.cardPlace !== "hidden" && column.cardPlace !== "badges").map((column) => column.key);
  const keptCards = keptColumns(
    lineColumns.filter((column) => column.cardKeep !== false).map((column) => column.key),
    list.data,
    (key, row) => {
      const column = lineColumns.find((one) => one.key === key);
      return column ? valueOf(column, row) : null;
    },
    nested,
    alwaysKept,
  );
  // A list whose labelled values are all short sets them in one line from the left on every card.
  const packedCards =
    !nested &&
    wideCards.size === 0 &&
    alwaysKept.length === 0 &&
    packedLines(
      lineColumns
        .filter((column) => column.cardPlace !== "hidden" && column.cardPlace !== "badges" && list.data.some((row) => { const value = valueOf(column, row); return !isEmpty(value) && !isBadge(value); }))
        .map((column) => column.key),
      list.data,
      (key, row) => {
        const column = lineColumns.find((one) => one.key === key);
        return column ? valueOf(column, row) : null;
      },
    );
  const breakpoint = cardBreakpoint === false ? undefined : cardBreakpoint ?? tableWidth(tableColumns, actionCell);

  const leading = narrowing ? <CrudList.ChipFilter field={narrowing.field} state={narrowing.state} options={[...narrowing.options]} /> : null;
  const chipRow =
    on("chips") && chips ? (
      <CrudList.ChipFilter
        field={`${chips.field}.${SearchOperator.IN}`}
        state={list.filters}
        options={countedChips(chips, (label, count) => t("recordList.chipCount", { label, count: grouped(count) ?? "" })).map((option) => {
          const tone = chipTones?.[option.value];
          // A dot only for a tone that says something; the chip's ground still tells a lit chip apart.
          return tone && tone !== "neutral" ? { ...option, icon: <span aria-hidden {...slotAttributes(recordChipDotStyle, { tone })} /> } : option;
        })}
      />
    ) : null;
  // Beside a filter control the search starts narrow and grows to its full width, so a list beside a
  // detail panel keeps the count, the chips, the search and the filter on one row instead of wrapping
  // at the search's full width. Below the toolbar's fold the count keeps the first row and the search
  // takes the whole second row with its filter and column controls.
  // A field the page's figure tiles narrow and this list offers no way to narrow by gets a faceted
  // filter of its tiles' values, so a pressed tile shows in the bar as an active value and clears
  // there. A chip row on the field stays the one place it is chosen.
  const tileFacets = missingTileFacets(useTileFacets(), {
    filterFields: filters.map((filter) => filter.field),
    chipField: chips?.field,
    narrowingKey: narrowing?.field,
  });
  // A filter over a field the page forces (a tab pins `status.equals`) is not drawn: the forced value
  // wins in the request, so its control would open, take a choice and change not one row.
  const filterDefs: FilterDef[] = filtersOutsideForced({ ...serverList?.forced }, [
    ...filters.map(filterDef),
    ...tileFacets.map((facet): FilterDef => ({ type: "faceted", field: facet.field, label: facet.label, options: [...facet.options], multiSelect: true })),
  ]);
  const filtered = on("filters") && filterDefs.length > 0;
  // A page's own hint names the fields the box looks in and no longer says that it searches, so the
  // magnifier says it, as in the quick search. With `keyboard` the framework draws one of its own.
  const magnified = searchPlaceholder !== undefined && !keyboard;
  const search = on("search") ? (
    <div
      data-flip-key="search"
      className={
        filtered
          ? `relative min-w-0 ${searchPlaceholder ? "max-w-72" : "max-w-60"} flex-1 basis-28 @max-md/record-list:max-w-none [&_input]:max-w-none`
          : `relative ${searchPlaceholder ? "w-72" : "w-60"} shrink-0 @max-md/record-list:w-auto @max-md/record-list:min-w-0 @max-md/record-list:basis-full [&_input]:max-w-none`
      }
      {...(magnified ? partAttributes(recordListHintedSearchStyle, {}) : {})}
    >
      {magnified ? (
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2"
          {...slotAttributes(quickSearchIconStyle, {})}
        />
      ) : null}
      <CrudList.Search
        value={list.filters.search}
        onChange={list.filters.setSearch}
        placeholder={searchPlaceholder}
        shortcut={keyboard ? "/" : undefined}
      />
    </div>
  ) : null;

  const selectable = bulkActions !== undefined && bulkActions.length > 0;
  // By record: a page turned, a chip pressed or a new record at the top of the list never moves the ticks onto other rows.
  const selection = useRowSelection(list.data, rowId);
  const runBulk = (action: RecordBulkAction<Row>) => {
    const outcome = action.run(selection.rows, selection.clear);
    // An action that only asked keeps the rows, for a reader who closes its question; one that could do nothing does too.
    if (outcome && outcome.tone !== "warning") selection.clear();
    if (outcome) announceOutcome(outcome, t("recordList.undo"));
  };

  return (
    // `data-pager="off"` marks a pager the caller turned off, so a check can tell it from a lost one.
    <div ref={rootRef} className="@container/record-list" data-pager={on("pagination") ? undefined : "off"} {...slotAttributes(recordListStyle, { nested })}>
    <ListStatus list={list} reading={reading} />
    <TableCardFrameContext.Provider value={listFrame}>
    <CrudList listKey={listKey} defaultViewMode={openView} onViewModeChange={viewToggle ? remembered.remember : undefined}>
      {/* The sort menu stands only over cards, which the list knows inside its own context: over a
          table it adds nothing, so a toolbar group is never opened for it there. */}
      <CardModeAware>
        {(cardMode) => {
          const sortItem = cardMode ? sortMenu : null;
          return (
            filtered ? (
              <CrudList.FilterBar
                filters={filterDefs}
                state={list.filters}
                count={counted ? total : undefined}
                countLoading={counted && total === undefined}
                leading={
                  arrangeControl || sortItem ? (
                    <>
                      {arrangeControl}
                      {sortItem}
                    </>
                  ) : undefined
                }
                // The quick filters stand with the applied filters, set apart by a rule: on the row
                // while it holds them, on a line of their own under it once it does not (user decision
                // of 2026-12-18). A narrow frame keeps the count on the first line with the sort and the
                // filter at its end, the search across the second and each kind of badge on a line of its own.
                chips={
                  leading || chipRow ? (
                    <>
                      {leading}
                      {chipRow}
                    </>
                  ) : undefined
                }
                trailing={search ?? undefined}
                maxBadges={3}
                className="[&>[data-slot=crud-filter-bar-trailing]]:min-w-0 [&>[data-slot=crud-filter-bar-trailing]]:flex-1 [&>[data-slot=crud-filter-bar-trailing]]:flex-nowrap [&>[data-slot=crud-filter-bar-trailing]]:justify-end @max-md/record-list:[&>[data-slot=crud-filter-bar-leading]]:contents @max-md/record-list:[&>[data-slot=crud-filter-bar-leading]>[data-part=console-record-list-sort]]:order-1 @max-md/record-list:[&>[data-slot=crud-filter-bar-leading]>[data-part=console-record-list-sort]]:ml-auto @max-md/record-list:has-[[data-part=console-record-list-sort]]:[&>[data-slot=crud-filter-bar-trailing]>[data-slot=crud-filter-bar-segment]]:ml-0 @max-md/record-list:[&>[data-slot=crud-filter-bar-trailing]]:contents @max-md/record-list:[&>[data-slot=crud-filter-bar-trailing]>[data-slot=crud-filter-bar-segment]]:order-1 @max-md/record-list:[&>[data-slot=crud-filter-bar-trailing]>[data-slot=crud-filter-bar-segment]]:ml-auto @max-md/record-list:[&>[data-slot=crud-filter-bar-trailing]>[data-flip-key=search]]:order-2 @max-md/record-list:[&>[data-slot=crud-filter-bar-trailing]>[data-flip-key=search]]:basis-full @max-md/record-list:[&>[data-slot=crud-filter-bar-badges]]:order-4 @max-md/record-list:[&>[data-slot=crud-filter-bar-badges]]:basis-full @max-md/record-list:[&_[data-slot=crud-filter-bar-badges-divider]]:hidden @max-md/record-list:[&_[data-slot=crud-filter-bar-badges-break]]:block"
              />
            ) : counted || leading || chipRow || search || arrangeControl || viewToggle || sortItem ? (
              // No filters to offer: the count, the chips and the search stand on their own row rather
              // than beside a filter control that would open onto nothing.
              // The same inset as the filter bar, so the toolbar's first item lines up with the table's
              // first-column text whatever the toolbar holds.
              <Flex align="center" gap="sm" wrap justify="between" {...partAttributes(recordListToolbarStyle, {})}>
                <Flex align="center" gap="sm" wrap>
                  {counted ? <ListTotalBadge count={total} /> : null}
                  {leading}
                  {chipRow}
                  {arrangeControl}
                  {sortItem}
                  {viewToggle ? <CrudList.ViewToggle /> : null}
                </Flex>
                {search}
              </Flex>
            ) : null
          );
        }}
      </CardModeAware>
      <KeptReadNotice read={keptRowsOf(list)} place={nested ? "between" : "card"} />
      <CrudList.Table<Row>
        data={list.data}
        rowId={rowId}
        rowName={(row: Row) => rowNameOf(columns, row)}
        activeRowId={activeRowId ?? null}
        onRowClick={onRowClick}
        selectable={selectable}
        selectedIndices={selectable ? selection.selected : undefined}
        onSelectionChange={selectable ? selection.toggle : undefined}
        onSelectAll={selectable ? selection.toggleAll : undefined}
        keyboardNav={keyboard}
        density="compact"
        sort={on("sort") && list.sort.field ? { field: list.sort.field, direction: list.sort.direction } : null}
        onSortChange={on("sort") ? (next) => list.sort.setSort(next.field, next.direction) : undefined}
        reorder={
          arranged
            ? {
                orderField: reorder.orderField,
                idField: reorder.idField,
                onReorder: async (items: Row[]) => {
                  await settled(reorder.onReorder(orderUpdates(list.data, items, reorder.idField, reorder.orderField)));
                },
              }
            : undefined
        }
        groupBy={
          on("groups") && groupBy && !arranged
            ? {
                // An empty constant is no group: handed on as a key it is labelled as an enum value that does not exist.
                of: (row: Row) => enumValueOf((row as Record<string, unknown>)[groupBy.field]) || null,
                order: groupBy.order,
                label: groupBy.label,
                ungrouped: groupBy.ungrouped ?? t("recordList.ungrouped"),
              }
            : undefined
        }
        actions={rowActions.length > 0 ? rowActions : undefined}
        actionVariant={labelled ? "outline" : undefined}
        actionColumnWidth={labelled ? actionCell : undefined}
        // With no rows the table says why: the page's own empty state, or inside a record (where the
        // list is one part of the panel) the compact sentence centred in the list's place. A read that
        // failed is asked for again from either: a reader inside a record would have to leave it otherwise.
        emptyReason={list.emptyReason}
        onRetry={list.retry}
        isLoading={list.isLoading}
        busy={reading}
        emptyState={empty}
        filteredEmptyState={filteredEmpty}
        slots={
          nested
            ? {
                empty: ({ reason }) => {
                  const declared = reason === "no-data" ? empty : reason === "no-filter" ? filteredEmpty : undefined;
                  if (declared) return <EmptyState size="sm" title={declared.title} description={declared.description} />;
                  const again = reason === "error" || reason === "unavailable" ? list.retry : undefined;
                  return (
                    <CrudList.Empty
                      reason={reason}
                      action={
                        again ? (
                          <Button type="button" variant="outline" size="sm" onClick={again}>
                            {tUi("common.retry")}
                          </Button>
                        ) : undefined
                      }
                    />
                  );
                },
              }
            : undefined
        }
        cardBreakpoint={titleColumn ? breakpoint : undefined}
        gridView={viewToggle ? true : undefined}
        // A list inside a record has no table head above its cards, so there every value carries its
        // column header (「차수 1」) rather than standing bare.
        cardTitle={
          titleColumn
            ? ({ row }) =>
                nested ? (
                  <Flex align="center" gap="sm" minSize>
                    <Text as="span" size="caption" tone="muted" className="w-16 shrink-0">
                      {titleColumn.header}
                    </Text>
                    {cellOf(titleColumn, row)}
                  </Flex>
                ) : (
                  cellOf(titleColumn, row)
                )
            : undefined
        }
        cardContent={
          lineColumns.length > 0
            ? ({ row }) => {
                const layout = cardLayout(
                  lineColumns.map((column) => ({ key: column.key, header: column.header, place: nested ? "lines" : column.cardPlace, value: valueOf(column, row), wide: wideCards.has(column.key), keep: !packedCards && keptCards.has(column.key) })),
                );
                return (
                  <Stack gap="xs">
                    {layout.badges.length > 0 ? (
                      <Flex wrap align="center" gap="xs">
                        {layout.badges.map((badge) => (
                          <RecordValueView key={badge.key} value={badge.value} />
                        ))}
                      </Flex>
                    ) : null}
                    {layout.lines.length > 0 && packedCards ? (
                      <Flex wrap align="center" gap="md">
                        {layout.lines.map((line) => (
                          <Flex key={line.key} align="center" gap="xs">
                            <Text as="span" size="caption" tone="muted">
                              {line.header}
                            </Text>
                            <RecordValueView value={line.value} />
                          </Flex>
                        ))}
                      </Flex>
                    ) : layout.lines.length > 0 ? (
                      <Grid columns={2} gap="xs" gapX="sm" className={`items-center ${CARD_LINES_GRID}`}>
                        {/* A label and its value are two cells of one grid, so the label column is as wide as the longest label and no wider than the kit's cap. */}
                        {layout.lines.map((line) => (
                          <Fragment key={line.key}>
                            <Text as="span" size="caption" tone="muted" className={line.wide ? "col-start-1" : undefined}>
                              {line.header}
                            </Text>
                            <Flex flex minSize align="center" className={line.wide ? CARD_LINE_WIDE_VALUE : undefined}>
                              <RecordValueView value={line.value} />
                            </Flex>
                          </Fragment>
                        ))}
                      </Grid>
                    ) : null}
                  </Stack>
                );
              }
            : undefined
        }
      >
        {tableColumns.map((column) => (
          <CrudList.Column<Row>
            key={column.key}
            field={column.field}
            // A column with no field (a cell built from several) is known by its key, so the columns
            // menu can offer it and a narrower pane dropping the column before it cannot rename it.
            id={column.field === undefined ? column.key : undefined}
            header={column.header}
            width={column.width}
            minWidth={column.width === undefined ? column.minWidth : undefined}
            minTableWidth={column.minTableWidth}
            leadsBelow={column.leadsBelow}
            foldsInto={column.foldsInto === undefined ? undefined : (row) => (isEmpty(valueOf(column, row)) ? undefined : drawnKeyOf(column.foldsInto))}
            hideable={!naming.has(column.key)}
            fitContent={wholeColumns.has(column.key)}
            align={column.align}
            sortable={on("sort") && column.field !== undefined && column.sortable !== false}
          >
            {column.value || column.wrap || column.emphasis || column.minWidth !== undefined ? ({ row }) => cellIn(column, row) : undefined}
          </CrudList.Column>
        ))}
      </CrudList.Table>
      {on("pagination") ? (
        <CrudList.Pagination
          page={list.pagination.page}
          pageSize={list.pagination.pageSize}
          total={total}
          totalPages={totalPages}
          onPageChange={list.pagination.setPage}
          onPageSizeChange={list.pagination.setPageSize}
        />
      ) : null}
      {more?.hasMore ? (
        <Flex justify="center">
          <Button variant="outline" size="sm" onClick={more.onMore} disabled={more.loading}>
            {t(more.loading ? "recordList.loadingMore" : "recordList.more")}
          </Button>
        </Flex>
      ) : null}
    </CrudList>
    </TableCardFrameContext.Provider>
    {selectable ? (
      // Over the foot of the window, centred; the bar takes the pointer only while it is open. As wide
      // as its actions (`w-max`): a fixed box placed from the middle of the window is otherwise only
      // as wide as the half to its right, and its buttons fell to a second line.
      <div className="pointer-events-none fixed bottom-12 left-1/2 z-40 w-max max-w-screen -translate-x-1/2 [&>[data-open=true]]:pointer-events-auto">
      <BulkActionBar
        count={selection.rows.length}
        countLabel={t("recordList.selected")}
        onClear={selection.clear}
        clearLabel={t("recordList.clearSelection")}
      >
        {bulkActions.map((action) => (
          <Button key={action.label} variant="ghost" size="sm" onClick={() => runBulk(action)}>
            {action.icon}
            {action.label}
          </Button>
        ))}
      </BulkActionBar>
      </div>
    ) : null}
    </div>
  );
}

export * from "./record-list-types";
export * from "./record-list-actions";
export * from "./record-list-view";
