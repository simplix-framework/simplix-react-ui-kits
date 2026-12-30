import type { ReadersQuestion } from "./list-wait";
import type { ReactNode } from "react";
import { type ActionType, type CrudListFilters, type EntityFacet, SearchOperator, type StatusTone, type UseCrudListResult } from "@simplix-react/ui";

import type { CardPlace } from "./record-card";
import type { RecordRowTarget } from "./record-row-record";
import type { RecordValue } from "./record-value";

/**
 * The request a list was built under (`withForced`), which a page that pins a field (a tab's
 * `status.equals`) hands back with its list controller so the bar can leave that field's control out.
 */
interface ForcedBy {
  readonly forced?: Readonly<Record<string, unknown>>;
}

/** One column of a {@link RecordList}. */
export interface RecordColumn<Row> {
  /** What tells the column apart, among its siblings. */
  readonly key: string;
  /** The header, in the reader's language. */
  readonly header: string;
  /** The row field the column shows, sorts by and searches. */
  readonly field?: keyof Row & string;
  /** What the cell shows when it is more than the field's text: a second line, a badge, a link. */
  readonly value?: (row: Row) => RecordValue;
  /** A fixed width in px, for a value of known size: a time, an identifier, a status. */
  readonly width?: number;
  /**
   * A floor in px for free text (a title, a reason, a summary): the column never draws narrower and
   * takes the table's spare width, so the key text gets the room a short column would waste.
   * Ignored when {@link width} is set.
   */
  readonly minWidth?: number;
  /** Lets the cell's text wrap onto more lines instead of being cut, for long text: a clause, a scope. */
  readonly wrap?: boolean;
  /**
   * `"end"` sets the header and the cells against the end edge in tabular numerals, for a figure a
   * reader compares down the column: an amount, a balance, a count. Absent, the start edge.
   */
  readonly align?: "start" | "end";
  /**
   * Draws the cell's text emphasised (heavier, in figures that line up), for the value a reader
   * finds a row by when it is not the first column's name: a card's printed label. It applies to
   * the table cell and to the card title drawn from this column; a card's labelled lines stay plain.
   */
  readonly emphasis?: boolean;
  /** The width the table needs before this column is drawn; it is dropped from a narrow pane. */
  readonly minTableWidth?: number;
  /**
   * Drawn at every pane width, like the leading column and the one the rows are sorted by: a column
   * without which another drawn column reads wrong (a withdrawal beside "granted").
   */
  readonly keep?: boolean;
  /**
   * The table width below which the column is drawn ahead of the others: the one that names the row
   * of a list that leads with a state or a time, which a narrow pane beside a record leaves no room
   * for the name after. It titles the list's cards too, unless `cardTitle` names another column. The
   * columns menu and a card's lines keep the declared order.
   */
  readonly leadsBelow?: number;
  /**
   * The key of the column whose cell states this value under its own, with this column's header,
   * while {@link minTableWidth} leaves this one no room: a value the row is read for at every width.
   * A row with no value for this column states nothing. The leading column and the one the rows are
   * sorted by, which are drawn at every width otherwise, fold too where they name a cell here.
   * A column marked {@link keep} is always drawn and never folds.
   */
  readonly foldsInto?: string;
  /**
   * `false` on a column that names the row: the columns menu lists it checked and does not let the
   * reader switch it off. Where no column says so, the leading one is held that way.
   */
  readonly hideable?: boolean;
  /** Whether the header sorts the rows; on for a column with a field unless said otherwise. */
  readonly sortable?: boolean;
  /**
   * Where the value goes when the row is drawn as a card: in the unlabelled badge row under the
   * title, in the labelled grid, or left off. By default a value drawn as badges joins the badge
   * row and any other takes the grid.
   */
  readonly cardPlace?: CardPlace;
  /**
   * Whether a card whose own value is empty keeps this column's cell. Absent, a card keeps it when
   * some card of the page fills it, and no card draws a column that none fills. `false` for a
   * column drawn only on some rows (a due date on open rows only), whose absence is the point
   * rather than a gap. `true` for a column every card holds even when none fills it, so the cards
   * keep one height whatever the data (the line reads as a dash).
   */
  readonly cardKeep?: boolean;
  /**
   * The tone each value of the column's badge takes, keyed by the value: an enum column the record
   * contract draws carries the tones it draws with. A chip row over the column's field dots each
   * chip in its value's tone where the product chose toned chips (`ConsoleProduct.chips`).
   */
  readonly tones?: Readonly<Record<string, StatusTone>>;
}

/** A filter the list's filter bar offers. */
export type RecordFilter<Row> =
  | {
      readonly kind: "text";
      readonly field: keyof Row & string;
      readonly label: string;
      /**
       * The operators the endpoint accepts on this field, first one the default. A field the server
       * matches only whole (an address found through its hash) takes `[EQUALS]`: offered `contains`,
       * the search answers an empty page and no error. Absent, contains and equals.
       */
      readonly operators?: readonly SearchOperator[];
      /** The values to pick from where the field holds a closed set; absent, the reader types. */
      readonly options?: readonly { readonly value: string; readonly label: string }[];
      /**
       * The list always holds a value for it, as for a scope the endpoint reads one of and has no
       * 「all」 for: its chip has no remove button and clearing the filters keeps it.
       */
      readonly required?: boolean;
    }
  | { readonly kind: "number"; readonly field: keyof Row & string; readonly label: string }
  /**
   * A period: rows whose `yyyy-MM-dd` (or ISO date-time) value falls between the picked days. For an
   * instant, `zone` is the zone the picked days start and end in; without it they are the browser's days.
   */
  | { readonly kind: "dateRange"; readonly field: keyof Row & string; readonly label: string; readonly dateOnly?: boolean; readonly zone?: string }
  /** One or several countries, picked by name: rows whose field holds one of their codes. */
  | { readonly kind: "country"; readonly field: keyof Row & string; readonly label: string }
  /**
   * On or off: rows whose boolean value is true while the toggle is on, and false once it is
   * switched off. With `onOnly`, switching it off clears it: off is no condition.
   */
  | { readonly kind: "toggle"; readonly field: keyof Row & string; readonly label: string; readonly onOnly?: boolean }
  | {
      readonly kind: "choice";
      readonly field: keyof Row & string;
      readonly label: string;
      readonly options: readonly { readonly value: string; readonly label: string }[];
    }
  /**
   * The key of another record, filtered by that record's name: the options are a server search of
   * the referenced entity (a directory outgrows one page), and a picked value keeps its name. The
   * `facet` is what the project's `createEntityFacet` hook answers with for this list's filters.
   */
  | { readonly kind: "entity"; readonly field: keyof Row & string; readonly label: string; readonly facet: EntityFacet };

/**
 * The verbs the kit names beyond the framework's action types, each with its own glyph, so a screen
 * never borrows an unrelated type (`duplicate` for a retry) to reach the icon strip.
 */
export type RecordVerbType = "retry" | "reset" | "test" | "reprocess" | "enable" | "disable" | "suspend" | "reinstate" | "cancel" | "revoke" | "upload" | "grant" | "adjust" | "approve" | "reject";

/**
 * A row action, in the row's action cell.
 *
 * <p>One action serves a verb that flips with the row's state: give `label` and `type` as
 * functions of the row and the strip draws Disable on an enabled row and Enable on a disabled one,
 * each with its own glyph, so a list never carries two actions of which one is always disabled.
 * A function `type` returns a kit verb ({@link RecordVerbType}), because a framework type's glyph
 * is the framework's and cannot follow the row. A fixed `label` and `type` stay valid.
 */
export interface RecordAction<Row> {
  readonly type: ActionType | RecordVerbType | ((row: Row) => RecordVerbType);
  readonly label: string | ((row: Row) => string);
  readonly onClick?: (row: Row) => void;
  /** Rows the action is drawn for but cannot run on, with the reason a reader hovers to see. */
  readonly disabled?: (row: Row) => string | false | undefined;
  /**
   * The glyph the icon strip draws instead of the type's. An action with its own glyph is told
   * apart from another of its type by that glyph, so the strip stays icon-only.
   */
  readonly icon?: ReactNode;
}

/** What a bulk action reports once it has run: what changed, and how to take it back. */
export interface RecordOutcome {
  readonly message: string;
  readonly tone?: "success" | "info" | "warning";
  /** Restores what the action changed; given, the toast offers 「실행 취소」, which runs it once. */
  readonly undo?: () => void;
}

/** An action on the rows the reader has selected, in the bar that rises while any are. */
export interface RecordBulkAction<Row> {
  readonly label: string;
  readonly icon?: ReactNode;
  /**
   * Runs on the selected rows. Returning an outcome reports it in a toast and lets the rows go; one
   * of tone `warning` says that nothing was done, so the rows stay selected.
   *
   * <p>An action that asks first (a dialog) returns nothing: the rows stay selected under its
   * question, for a reader who closes it. Once it has run it reports through
   * {@link announceOutcome} and calls `letGo`. Rows it deleted leave the list and need no call.
   */
  readonly run: (rows: readonly Row[], letGo: () => void) => RecordOutcome | void;
}

/**
 * The list's features. Every one is on; a screen turns one off by naming it, so no list on any
 * screen goes without search, filters, sorting or paging by accident. The row count never turns
 * one off: the toolbar and the pager stay put as the reader moves between tabs.
 */
export interface RecordListFeatures {
  readonly search?: boolean;
  readonly filters?: boolean;
  readonly chips?: boolean;
  readonly sort?: boolean;
  readonly groups?: boolean;
  readonly rowActions?: boolean;
  /**
   * The count of rows. `"filtered"` draws it only while a search or a filter narrows the rows, for
   * a list whose tab already carries the same total; the screen says so, the list never decides it.
   */
  readonly count?: boolean | "filtered";
  readonly pagination?: boolean;
}

/** Props for {@link RecordList}. */
export interface RecordListProps<Row> {
  /** The rows, filtered, sorted and paged in memory. Ignored when {@link list} is given. */
  readonly rows?: readonly Row[];
  /**
   * Whether the read behind {@link rows} has not answered yet: the list then draws its loading rows and an
   * unknown total, where no rows alone would say that there are none.
   */
  readonly rowsLoading?: boolean;
  /**
   * Set while the read behind {@link rows} failed. With no row the table's place says that they could not be loaded and
   * offers to read again (`onRetry`, usually the query's `refetch`). Rows of an earlier answer stay drawn, under one line that says
   * that they were not refreshed, and as of when they stand where `at` (the query's `dataUpdatedAt`) says it. A {@link list}
   * says both by itself.
   */
  readonly rowsFailure?: { readonly onRetry: () => unknown; readonly at?: number };
  /**
   * A list the server pages: a `useCrudList` result in `"server"` mode. The search, the filters, the
   * sort and the pager then drive its request instead of the rows in memory, and the count is the
   * server's total.
   */
  readonly list?: UseCrudListResult<Row> & ForcedBy & ReadersQuestion;
  readonly columns: readonly RecordColumn<Row>[];
  /** The value that names a row, in the address and in the open panel. */
  readonly rowId: (row: Row) => string;
  /** The row whose record stands open beside the list. */
  readonly activeRowId?: string | null;
  readonly onRowClick?: (row: Row) => void;
  /**
   * The record a row stands for, read by a list inside a record's detail alone: a press on the row
   * opens that record's peek in place of the window that repeats the row's values, and the row's
   * first text carries the way there for a keyboard and a screen reader, named by the record. Where
   * it answers `undefined`, or names a kind the app registered no peek for or the reader may not
   * read, the row keeps its window. A page's own list ignores it: its rows open their record beside
   * the list, through {@link onRowClick}.
   */
  readonly rowRecord?: (row: Row) => RecordRowTarget | undefined;
  /** The filters the filter bar offers. */
  readonly filters?: readonly RecordFilter<Row>[];
  /** A chip row that narrows by one field. */
  readonly chips?: {
    readonly field: keyof Row & string;
    readonly options: readonly { readonly value: string; readonly label: string }[];
    /**
     * How many rows each option holds, drawn after its label (「Failed · 12」). An option the
     * record leaves out draws its bare label; `useStatusCounts` gives one with every value filled.
     */
    readonly counts?: Readonly<Record<string, number>>;
  };
  /**
   * Group headings by one field, in this order. An enum field groups by its constant, whatever
   * shape the server sends it in, and `label` names a heading (the enum's translated label). A row
   * whose field holds no value sits last under `ungrouped`, which reads "Not set" where the screen
   * names none.
   */
  readonly groupBy?: { readonly field: keyof Row & string; readonly order?: readonly string[]; readonly label?: (key: string) => string; readonly ungrouped?: string };
  readonly actions?: readonly RecordAction<Row>[];
  readonly searchPlaceholder?: string;
  readonly pageSize?: number;
  readonly empty?: { readonly title: string; readonly description?: string };
  /**
   * What the list says when lit filters or chips match nothing (the page's own words for an empty
   * chip: what the chip means and how to widen it). Absent, the framework's "No matching items" card
   * stays. {@link empty} says only that there is nothing yet, so a page that words both hands both.
   */
  readonly filteredEmpty?: { readonly title: string; readonly description?: string };
  /** Features to turn off; everything not named is on. */
  readonly features?: RecordListFeatures;
  /**
   * A narrowing of the screen's own, drawn as a chip row before the list's chips: the field it
   * writes, the filter state the screen holds and reads into its request, and the choices. The
   * list draws the row; a screen never hands it a drawn control.
   */
  readonly narrowing?: {
    readonly field: string;
    readonly state: CrudListFilters;
    readonly options: readonly { readonly value: string; readonly label: string }[];
  };
  /**
   * The list's width in px below which each row is drawn as a card: the first column as the card's
   * title, the others as labelled lines under it, the row actions beside the title. Absent, it is
   * the width the table needs to hold its columns ({@link tableWidth}); `false` keeps the table.
   */
  readonly cardBreakpoint?: number | false;
  /**
   * How the rows are drawn. `"table"` (the default) is the table, which falls to cards below
   * {@link cardBreakpoint}. `"cards"` draws every row as a card in a grid at every width, the same
   * card the narrow table falls to: the card title column, the badge row, the labelled lines and the
   * row actions beside the title, so every column declaration serves both presentations.
   */
  readonly presentation?: RecordPresentation;
  /**
   * Offers the reader a switch between the table and the cards, in the toolbar. The presentation is
   * what the list opens in; the reader's choice replaces it on the next visit. A list drawn as cards
   * always offers the switch (`presentation="cards"` makes this `true` whatever is passed), so a
   * cards list without it cannot exist; a table list offers it only where the screen's design says
   * its rows are also read as units.
   */
  readonly viewToggle?: boolean;
  /**
   * What names this list among the lists of the product, for the browser to remember the reader's
   * view and the columns the reader switched on or off under. Absent, the key is derived from the
   * list's columns ({@link derivedViewKey}), so a list remembers both without a key set by hand.
   *
   * <p>A derived key changes with the columns, and what was remembered is then left behind: name a
   * list whose readers' columns have to outlive a column added or taken out. The columns are kept
   * only where the product gives the framework a store (`ColumnChoiceProvider`).
   */
  readonly viewKey?: string;
  /**
   * The key of the column drawn as the card's title. Absent, the column that leads a narrow table
   * ({@link RecordColumn.leadsBelow}) titles the card, and the first column where none does. The other
   * columns keep their order as the card's badges and labelled lines.
   */
  readonly cardTitle?: string;
  /**
   * Lets the reader select rows (a checkbox column with select-all) and act on the selection from
   * a bar that rises while any are selected.
   */
  readonly bulkActions?: readonly RecordBulkAction<Row>[];
  /**
   * Gives the page's keys to this list: `/` moves into the search, `j` and `k` step along the
   * rows, `x` selects the marked row and `Enter` opens it. One list per screen takes them.
   */
  readonly keyboard?: boolean;
  /**
   * Lets the reader put the rows in order by dragging them. A toolbar control turns the arrangement
   * on: the list then sorts by {@link RecordReorder.orderField}, draws a drag handle on each row and
   * drops its group headings, since the order is one sequence across every group. Turned off, the
   * list returns to the sort and the headings it had.
   */
  readonly reorder?: RecordReorder<Row>;
  /**
   * Marks {@link rows} as a window that grows by a cursor the server names rather than a set the
   * list can count: every loaded row is drawn, the count and the pager are left out (neither has a
   * total to state), and a 「Show more」 control under the rows reads the next page.
   */
  readonly more?: RecordListMore;
}

/** The cursor half of a {@link RecordList} whose rows arrive a page at a time. */
export interface RecordListMore {
  /** Whether the server named a further page. The control is drawn only then. */
  readonly hasMore: boolean;
  /** Whether the next page is being read; the control is disabled meanwhile. */
  readonly loading?: boolean;
  readonly onMore: () => void;
}

/** How a {@link RecordList} writes a new order: the field, the row key, and the request. */
export interface RecordReorder<Row> {
  readonly orderField: keyof Row & string;
  readonly idField: keyof Row & string;
  /** Sends the rows' new positions, as {@link orderUpdates} computes them. */
  readonly onReorder: (updates: readonly Readonly<Record<string, unknown>>[]) => unknown;
}

/** How a {@link RecordList} draws its rows: as a table, or as a grid of cards. */
export type RecordPresentation = "table" | "cards";
