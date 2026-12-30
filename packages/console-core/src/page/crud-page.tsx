import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { ListDetail, QueryFallbackPaneProvider, type CrudListFilters, type CrudNavigateOptions, useCrudNavigation, useCrudPageState, openFormOf, useRecordOnPhone, useUIDefaults } from "@simplix-react/ui";

import { RecordPaneContext } from "../layout/record-pane";

import type { TileFilters } from "../layout";

import { TileFacetsProvider, tileFacets } from "../entity/tile-facets";
import type { KeptRead } from "../notice/kept-read-notice";
import { useStandingView } from "../shell/scroll-places";
import { ConsolePage } from "./console-page";
import type { DetailPresentationSwitchProps } from "./detail-presentation-switch";
import { useDetailWidthLimits, type DetailWidth } from "./detail-width";
import type { DetailWidthSetting } from "./detail-width-memory";
import { listFillClasses } from "./crud-page-fill";
import { KeptRecordStateContext, useKeptRecordStateOf } from "./kept-record-state";
import { searchToType } from "./crud-page-search";
import { RecordPaneFallback, UndrawnPanel } from "./record-pane-fallback";
import type { ConsoleSearch, PageNoticeSpec, PageSpec } from "./types";

/**
 * A page notice raised by a state: drawn while `when` holds and not at all otherwise, so a screen
 * declares every notice it can raise in one list instead of building the list conditionally.
 */
export interface CrudPageNotice extends PageNoticeSpec {
  /** Whether the state the notice is about holds now. A count still being read is `false`. */
  readonly when: boolean;
  /**
   * Set where the notice is about figures of an earlier answer: the page then draws its one line over the
   * figures (`PageSpec.kept`) in place of a card, which a reader could put away for good.
   */
  readonly kept?: KeptRead;
}

/**
 * The cards of the notices whose state holds, in their declared order.
 *
 * @param notices every notice the page can raise
 */
export function raisedNotices(notices: readonly CrudPageNotice[] | undefined): PageNoticeSpec[] {
  return (notices ?? []).filter((one) => one.when && !one.kept).map(({ when: _when, kept: _kept, ...notice }) => notice);
}

/** The list state a {@link CrudPage} reads: what its figures narrow, and the search box an address fills. */
export type CrudPageListFilters = TileFilters & Partial<Pick<CrudListFilters, "setSearch">>;

/** Where a {@link CrudPage} opens the record a reader picked. */
export type CrudPagePresentation = "panel" | "drawer" | "dialog" | "page";

/** What a {@link CrudPage}'s render functions are handed to move between its views. */
export interface CrudPageNavigation {
  /** The record standing open, if any. */
  readonly selectedId: string | undefined;
  readonly showList: () => void;
  readonly showDetail: (id: string) => void;
  readonly showNew: () => void;
  readonly showEdit: (id: string) => void;
  /** Closes the open record back to the list, wherever it is presented. */
  readonly closePanel: () => void;
}

/** How the record a {@link CrudPage} opened is presented, and how it closes back to the list. */
export interface CrudPresentation {
  readonly presentation: CrudPagePresentation;
  /** Returns to the list, whatever the presentation. */
  readonly close: () => void;
  /** The reader's switch between presentations, drawn at the top right of the record's head. */
  readonly presentationSwitch?: DetailPresentationSwitchProps;
}

const CrudPresentationContext = createContext<CrudPresentation | undefined>(undefined);

/**
 * Hands a record the presentation it is drawn in, for a host that mounts a record component itself
 * (a story, a screen with its own modal) instead of through a {@link CrudPage}. Such a record holds
 * its own state, apart from that of the record it may stand over.
 */
export function CrudPresentationProvider({ value, children }: { readonly value: CrudPresentation | undefined; readonly children?: ReactNode }) {
  return (
    <CrudPresentationContext.Provider value={value}>
      <KeptRecordStateContext.Provider value={undefined}>{children}</KeptRecordStateContext.Provider>
    </CrudPresentationContext.Provider>
  );
}

/**
 * The presentation of the record being drawn, so one record component can serve every
 * presentation of the same page. Undefined outside a {@link CrudPage}.
 */
export function useCrudPresentation(): CrudPresentation | undefined {
  return useContext(CrudPresentationContext);
}

/**
 * The title a record shown as the page publishes. On a phone the bar carries the title and the
 * header draws none, so the record keeps the list's title there as the place the reader is in; a bar
 * with no title reads as a screen with no name. Wider, the record's own identifier is the heading.
 */
export function recordPageTitle(onAPhone: boolean, listTitle: string): string {
  return onAPhone ? listTitle : "";
}

/** Props for {@link CrudPage}. */
export interface CrudPageProps {
  /** The page around the list: header, figures, notices, help, tabs. Its `body` is the list and its record. */
  readonly spec: Omit<PageSpec, "body">;
  readonly search: ConsoleSearch;
  /** Moves the address; `{ replace: true }` replaces the history entry instead of adding one. */
  readonly onNavigate: (search: ConsoleSearch, options?: CrudNavigateOptions) => void;
  /** Where a picked record opens; the installation's `UIProvider` default when absent. */
  readonly presentation?: CrudPagePresentation;
  /**
   * Lets the reader switch the presentation from the record's head. The open tab and what a part of
   * the record holds in `useKeptRecordState` stay as they were, and input that would go with the
   * switch is asked about first. The page draws the switch and keeps no choice: `value` and `onChange` come from whatever holds the setting, `remember` from
   * {@link useDetailPresentationMemory} or the product's own preference store.
   */
  readonly presentationSwitch?: DetailPresentationSwitchProps;
  /** A fixed list width in px while a record stands open beside it. */
  readonly listWidth?: number;
  /**
   * Accepted so a screen that names it compiles; it no longer changes the width. The record opens
   * at the width the theme names for its presentation (`--detail-<presentation>-width`), a tab
   * strip wider than that scrolls, and the reader can drag the record to another width.
   */
  readonly detailWidth?: DetailWidth;
  /**
   * The widths the reader chose for the record, by presentation, and how a change to one is kept.
   * Without it the reader can still drag the record, and the width lasts as long as the page.
   * {@link useDetailPresentationSetting} hands one that the browser remembers when the reader asks.
   */
  readonly detailWidths?: DetailWidthSetting;
  /**
   * The list's filter state: the figures narrow it, the state its chip row reads, and an address
   * carrying `?q=` types its text into the list's search box (`setSearch`) when the page opens.
   */
  readonly tileFilters?: CrudPageListFilters;
  /** Notices raised by the list's state, drawn directly under the figures after the spec's own notices. */
  readonly notices?: readonly CrudPageNotice[];
  readonly renderList: (nav: CrudPageNavigation) => ReactNode;
  readonly renderDetail: (id: string, nav: CrudPageNavigation) => ReactNode;
  /** The new record's form. A page without one opens the list for an address that says `?mode=new`. */
  readonly renderNew?: (nav: CrudPageNavigation) => ReactNode;
  /** The form that edits a record. A page without one opens the record for an address that says `?mode=edit`. */
  readonly renderEdit?: (id: string, nav: CrudPageNavigation) => ReactNode;
}

/**
 * A list page whose rows open a record: the console page with a list for its body and the record
 * beside it, over it from the right edge, or in its place.
 *
 * <p>The record's address is the page's (`?id=` and `?mode=`), so a reader can go back to an open
 * record, bookmark it and hand it on. How the record is presented is the installation's choice
 * (`UIProvider`'s `detailPresentation`) unless the page says otherwise.
 *
 * <p>A page never opens a pane it has nothing to draw in: with no `renderNew`, `?mode=new` opens
 * the list, and with no `renderEdit`, `?id=…&mode=edit` opens the record; the address is replaced
 * to match, so Back does not return to it.
 *
 * <p>And never one with nothing to read or press: a form that has no record to draw (still being
 * read, not there, out of the reader's range, or a read that failed) returns `QueryFallback`, which
 * the page draws in a frame with its title, the reason and the way back ({@link RecordPaneFallback}).
 * A record or an edit form answered with `null` is drawn the same way.
 */
export function CrudPage({
  spec,
  search,
  onNavigate,
  presentation,
  presentationSwitch,
  listWidth,
  detailWidths,
  tileFilters,
  notices,
  renderList,
  renderDetail,
  renderNew,
  renderEdit,
}: CrudPageProps) {
  const defaults = useUIDefaults();
  // A page handed no new or edit form never opens that view: an address naming it opens the list
  // or the record, and the framework corrects the address in place of the history entry.
  const nav = useCrudNavigation(search, onNavigate, { forms: { new: renderNew !== undefined, edit: renderEdit !== undefined } });
  // On a phone the record is the page, whatever the installation or the page chose: there is no
  // width for the list beside it, and a drawer or a dialog would cover the list while hiding the
  // way back behind a backdrop. A form that is open stays where it was opened when the window
  // crosses that width: in another place React would mount it anew, without what was typed. The
  // record under an open dialog stays for the same reason (`useHoldRecordPlace`).
  const { narrow, asPage } = useRecordOnPhone(openFormOf(nav.view, nav.selectedId));
  const shown = asPage ? "page" : (presentation ?? defaults.detailPresentation);
  // What is drawn in the list's place is a screen of its own to the region that scrolls: it opens at its top, and the
  // list stands where it was left once it is closed, with the row of the record in sight.
  const inPlaceOfList = shown === "page" && nav.view !== "list";
  useStandingView(inPlaceOfList ? `${nav.view}:${nav.selectedId ?? ""}` : "", inPlaceOfList ? nav.selectedId : undefined);
  const widthLimits = useDetailWidthLimits(shown);
  // `?q=`, from a link that opens the list searched (the console's search): typed into the list's
  // search box once, so the rows are the search the link named.
  const typed = useRef<string | undefined>(undefined);
  const setSearch = tileFilters?.setSearch;
  useEffect(() => {
    const text = searchToType(search.q, typed.current);
    if (text === undefined || !setSearch) return;
    typed.current = text;
    setSearch(text);
  }, [search.q, setSearch]);
  const { state, fade, closePanel } = useCrudPageState(shown, nav);
  // While a record gives way to the next one, the one still on screen is the one that is faded out.
  const keptState = useKeptRecordStateOf(`${state.view}:${(state.view === "detail" ? fade.displayedId : state.selectedId) ?? ""}`);
  const handed: CrudPageNavigation = {
    selectedId: nav.selectedId,
    showList: nav.showList,
    showDetail: nav.showDetail,
    showNew: nav.showNew,
    showEdit: nav.showEdit,
    // A record presented as a page has no panel to close, and without this it has no way back to
    // the list either: its close control returns to the list instead.
    closePanel: closePanel ?? nav.showList,
  };
  const record = (
    // No switch on a phone: the record is always the page there, so a switch would offer choices
    // that change nothing and show one of them as chosen while the page is what is drawn. Nor on a
    // form the window's width has left behind: opened as the page on a phone that was turned, it is
    // in none of the switch's places, and in a window narrowed since, every place looks the same and
    // a press would only drop what was typed.
    <CrudPresentationContext.Provider value={{ presentation: shown, close: handed.closePanel, presentationSwitch: narrow || asPage ? undefined : presentationSwitch }}>
    <KeptRecordStateContext.Provider value={keptState}>
    {/* A form that returns only its loading or missing state is drawn in a frame with the page's title and a way back. */}
    <RecordPaneContext.Provider value={{ title: spec.title, recordId: nav.selectedId, close: handed.closePanel }}>
    <QueryFallbackPaneProvider value={RecordPaneFallback}>
    <ListDetail.ViewSwitch
      state={state}
      fade={fade}
      renderDetail={(id) => renderDetail(id, handed) ?? <UndrawnPanel />}
      renderNew={renderNew ? () => renderNew(handed) : undefined}
      renderEdit={renderEdit ? (id) => renderEdit(id, handed) ?? <UndrawnPanel /> : undefined}
    />
    </QueryFallbackPaneProvider>
    </RecordPaneContext.Provider>
    </KeptRecordStateContext.Provider>
    </CrudPresentationContext.Provider>
  );

  // The list learns which fields the figure row narrows, so its filter bar can show a pressed tile.
  const listed = <TileFacetsProvider facets={tileFacets(spec.tiles)}>{renderList(handed)}</TileFacetsProvider>;
  // A page that asks for a filled layout hands its list the height the window leaves.
  const fill = listFillClasses(spec.layout, shown);
  const body =
    shown === "page" ? (
      // An open record keeps a height a form can be filled in at, in a window as low as a phone's on
      // its side; the page scrolls to the rest, as it does beside the list (`ListDetail`).
      nav.view === "list" ? listed : <div className="flex min-h-72 flex-1 flex-col">{record}</div>
    ) : (
      <ListDetail
        variant={shown}
        activePanel={nav.view === "list" ? "list" : "detail"}
        onClose={nav.showList}
        minDetailWidth={widthLimits.min}
        maxDetailWidth={widthLimits.max}
        onDetailWidthChange={detailWidths ? (width) => detailWidths.onWidthChange(shown, width) : undefined}
        onDetailWidthReset={detailWidths ? () => detailWidths.onWidthReset(shown) : undefined}
        {...(listWidth ? { listWidth } : { detailWidth: detailWidths?.widths[shown] ?? widthLimits.width })}
        className={fill.root}
      >
        <ListDetail.List className={fill.list}>{listed}</ListDetail.List>
        <ListDetail.Detail>{record}</ListDetail.Detail>
      </ListDetail>
    );

  // A record opened in the list's place is the page: its own identifier is the heading and the way
  // back names the list, so the list's title, figures, tabs and create action are not drawn over it.
  const recordAsPage = shown === "page" && nav.view === "detail";
  const raised = raisedNotices(notices);
  const declared = spec.notice === undefined ? [] : Array.isArray(spec.notice) ? spec.notice : [spec.notice];
  const listSpec: Omit<PageSpec, "body"> = {
    ...spec,
    kept: spec.kept ?? notices?.find((one) => one.when && one.kept)?.kept,
    notice: raised.length > 0 ? [...declared, ...raised] : spec.notice,
    tilesFilters: spec.tilesFilters ?? tileFilters,
  };
  // A page standing inside another keeps out of the header whichever view it shows.
  const pageSpec = recordAsPage ? { title: recordPageTitle(narrow, spec.title), layout: spec.layout, width: spec.width, embedded: spec.embedded } : listSpec;
  return <ConsolePage spec={{ ...pageSpec, body }} search={search} onNavigate={onNavigate} />;
}
