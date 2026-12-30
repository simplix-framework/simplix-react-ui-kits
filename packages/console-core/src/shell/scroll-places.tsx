import { type RefObject, useCallback, useLayoutEffect, useState } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";

/** The part of a router's history the places are kept by. */
interface ScreenHistory {
  readonly location: { readonly pathname: string; readonly state: object };
  subscribe(listener: (change: { readonly action: { readonly type: string } }) => void): () => void;
}

/** What of a screen stands in the region: the list it opens with, or what took the list's place. */
export interface StandingView {
  /** Names what took the list's place (`detail:7`). Empty for the list, and for a screen that has none. */
  readonly key: string;
  /** The record it was opened on, whose row is in sight once the list stands again. */
  readonly recordId?: string;
}

const LIST: StandingView = { key: "" };

/** Where a box that scrolls stands. The region has no `left`: it scrolls down alone. */
interface Spot {
  readonly left?: number;
  readonly top: number;
}

/** Where a screen was left: the region, and by name each area of the screen that scrolls by itself. */
interface Place {
  readonly path: string;
  readonly view: string;
  readonly top: number;
  readonly areas: ReadonlyMap<string, Spot>;
}

/** How many entries of the history keep a place. The one farthest from the present entry gives its place up first. */
const PLACES_KEPT = 100;

/** What a reader does to a page that settles where it stands: content that comes later moves it no more. */
const READER_ACTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * How long in ms a screen the reader comes back to is held at its place once it reached it. The page's header is
 * drawn after the screen and pushes it down, and a list whose record was saved is read again, which moves its rows.
 */
const HELD_FOR = 1_000;

const SCROLLS: readonly string[] = ["auto", "scroll"];

/**
 * The box that scrolls what stands in the column. The column scrolls itself, except where a stylesheet takes its
 * scrolling away and leaves it to the shell around it, as a phone does under the pinned actions of a record.
 */
function scrollerOf(column: HTMLElement | null): HTMLElement | null {
  for (let one = column; one; one = one.parentElement) if (SCROLLS.includes(getComputedStyle(one).overflowY)) return one;
  return column;
}

/**
 * What names an area of a screen that scrolls by itself. A part or a screen names its own with `data-scroll-place`; the
 * others are the framework's: the list beside its record, a record's body, a table wider than its pane, a chip row that
 * keeps to one line.
 */
const AREAS = '[data-scroll-place], [data-slot="crud-list-detail-list"], [data-slot="crud-detail-body"], [data-slot="table-container"], [data-slot="crud-chip-filter-chip"]:first-child';

/**
 * The areas of the screen that scroll by themselves now, by name. The box of an area is the named element, or the frame
 * around it that scrolls it: a stage board keeps its width, and the frame it is put in moves it sideways.
 */
function areasOf(column: HTMLElement): Map<string, HTMLElement> {
  const areas = new Map<string, HTMLElement>();
  const taken = new Set<HTMLElement>();
  for (const named of column.querySelectorAll<HTMLElement>(AREAS)) {
    let box: HTMLElement | null = named;
    while (box && box !== column) {
      const { overflowX, overflowY } = getComputedStyle(box);
      if (SCROLLS.includes(overflowX) || SCROLLS.includes(overflowY)) break;
      box = box.parentElement;
    }
    if (!box || box === column || taken.has(box)) continue;
    taken.add(box);
    const name = named.dataset.scrollPlace ?? named.dataset.slot ?? "";
    // Two of one name are told apart by their order.
    let key = name;
    for (let next = 2; areas.has(key); next++) key = `${name} ${next}`;
    areas.set(key, box);
  }
  return areas;
}

/** The row of a record in the list that stands in the column: a table's and a card's share a test id, a tree has its own. */
function rowOf(column: HTMLElement | null, recordId: string): HTMLElement | undefined {
  const names = [`list-row-${recordId}`, `tree-row-${recordId}`];
  return [...(column?.querySelectorAll<HTMLElement>("[data-testid]") ?? [])].find((one) => names.includes(one.dataset.testid ?? ""));
}

/**
 * The row that holds the focus and names itself (`data-focus-key`), as the framework gives it back once the record it opened is
 * closed: what was done in the record may have moved it away from the place its box is held at.
 */
function rowHeldIn(column: HTMLElement): HTMLElement | undefined {
  const row = document.activeElement?.closest<HTMLElement>("[data-focus-key]");
  return row && column.contains(row) ? row : undefined;
}

/** Whether any of a row shows in the box that scrolls it. */
function showsIn(scroller: HTMLElement, row: HTMLElement): boolean {
  const [box, one] = [scroller.getBoundingClientRect(), row.getBoundingClientRect()];
  return one.bottom > box.top && one.top < box.bottom;
}

/**
 * Holds one box at the place it was left at. It is set there again at each change of the screen, until a moment after it
 * got there: what it holds may still be read, and a part may set a place of its own as it is drawn.
 *
 * @param settled what is done once the box was set, with the box
 */
function createHold(spot: Spot, settled?: (box: HTMLElement) => void) {
  let reached = false;
  let over = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let steady: HTMLElement | undefined;
  // The browser would move the box by what is drawn above the place, which the place already counts.
  const keepSteady = (box: HTMLElement | undefined) => {
    if (steady === box) return;
    if (steady) steady.style.overflowAnchor = "";
    steady = box;
    if (box) box.style.overflowAnchor = "none";
  };
  const stop = () => {
    clearTimeout(timer);
    over = true;
    keepSteady(undefined);
  };
  return {
    /** The place it still waits for, while its content is too short for it or not there yet. */
    waitsFor: () => (reached ? undefined : spot),
    isOver: () => over,
    settle(box: HTMLElement | undefined, whenOver: () => void) {
      if (over || !box) return;
      keepSteady(box);
      box.scrollTop = spot.top;
      if (spot.left !== undefined) box.scrollLeft = spot.left;
      if (!reached && box.scrollTop >= spot.top - 1 && (spot.left === undefined || box.scrollLeft >= spot.left - 1)) {
        reached = true;
        timer = setTimeout(() => {
          stop();
          whenOver();
        }, HELD_FOR);
      }
      settled?.(box);
    },
    stop,
  };
}

/** The name the region itself is held under. */
const REGION = "";

/**
 * Where each screen of the history was left, in a region that outlives the screens it holds.
 *
 * <p>A place belongs to an entry of the history and lives in memory alone. Another address of one path (a
 * record opened beside its list, a tab, a filter) is one screen, and its entries keep one place each.
 *
 * <p>A record that takes the list's place, as every record does on a phone, is a screen of its own: it opens at its
 * top, and the list it is closed to stands where it was left, whether the reader went back to it or a button opened it.
 *
 * <p>An area of a screen that scrolls by itself ({@link AREAS}) is kept and given back with the region, by the same rules:
 * a day's lanes and the stages of a board stand still in a region that does not scroll at all.
 */
export function createScrollPlaces(history: ScreenHistory, region: () => HTMLElement | null) {
  const entry = () => ({ path: history.location.pathname, index: (history.location.state as { __TSR_index?: number }).__TSR_index ?? 0 });
  const places = new Map<number, Place>();
  let last = entry();
  /** The screen that stands in the region. */
  let standing: { readonly path: string; readonly view: StandingView } | undefined;
  /** The boxes that are held at their places: a screen is still too short for them, or was drawn a moment ago. */
  let held: { readonly waitsFor: (name: string) => Spot | undefined; readonly names: () => Iterable<string>; readonly stop: () => void } | undefined;

  /** Where the standing screen is. A box that still waits for its place was left at that one. */
  const placeNow = (path: string, view: string): Place => {
    const column = region();
    const areas = new Map<string, Spot>();
    for (const [name, box] of column ? areasOf(column) : []) areas.set(name, { left: box.scrollLeft, top: box.scrollTop });
    for (const name of held?.names() ?? []) {
      const waited = held?.waitsFor(name);
      if (waited && name !== REGION) areas.set(name, waited);
    }
    return { path, view, top: held?.waitsFor(REGION)?.top ?? scrollerOf(column)?.scrollTop ?? 0, areas };
  };

  const stand = (column: HTMLElement, left: Place | undefined, recordId: string | undefined) => {
    const holds = new Map<string, ReturnType<typeof createHold>>();
    holds.set(
      REGION,
      createHold({ top: left?.top ?? 0 }, (scroller) => {
        // The row may stand elsewhere by now: a save moved it, or no list was left to come back to. One that was
        // pressed while the edge of the region cut it stays cut, since the list stands as it was left.
        const row = recordId === undefined ? undefined : rowOf(column, recordId);
        if (row && !(left !== undefined && showsIn(scroller, row))) row.scrollIntoView?.({ block: "nearest" });
      }),
    );
    for (const [name, spot] of left?.areas ?? []) holds.set(name, createHold(spot));
    const stop = () => {
      for (const hold of holds.values()) hold.stop();
      redrawn.disconnect();
      for (const act of READER_ACTS) window.removeEventListener(act, stop, true);
      held = undefined;
    };
    const whenOver = () => {
      if ([...holds.values()].every((hold) => hold.isOver())) stop();
    };
    const settle = () => {
      const areas = holds.size > 1 ? areasOf(column) : undefined;
      for (const [name, hold] of holds) hold.settle(name === REGION ? (scrollerOf(column) ?? column) : areas?.get(name), whenOver);
      rowHeldIn(column)?.scrollIntoView?.({ block: "nearest" });
    };
    const redrawn = new MutationObserver(settle);
    settle();
    // A new screen stands at its top by that alone, and a form in it may open at a field further down.
    if (holds.size === 1 && !left?.top && recordId === undefined) return stop();
    redrawn.observe(column, { childList: true, subtree: true, characterData: true });
    for (const act of READER_ACTS) window.addEventListener(act, stop, { capture: true, passive: true });
    held = { waitsFor: (name) => holds.get(name)?.waitsFor(), names: () => holds.keys(), stop };
  };

  /** Where the screen of the present entry was left; `undefined` for one that is new. */
  const placeOf = (path: string, view: string, index: number): Place | undefined => {
    const own = places.get(index);
    if (own?.path === path && own.view === view) return own;
    // A record is closed by an entry of its own, so the list it is closed to is an earlier one of the same path.
    if (view !== LIST.key || standing?.path !== path) return undefined;
    for (let at = index - 1; places.get(at)?.path === path; at--) if (places.get(at)?.view === view) return places.get(at);
    return undefined;
  };

  return {
    /** Keeps the place of each entry the reader leaves. Answers how to stop. */
    follow(): () => void {
      last = entry();
      const stopFollowing = history.subscribe(({ action }) => {
        const next = entry();
        // The address moves on before the screen goes away. One that was never drawn leaves no place.
        if (standing && last.path === standing.path) places.set(last.index, placeNow(last.path, standing.view.key));
        // A new entry drops the ones the reader had gone back from.
        if (action.type === "PUSH") for (const index of places.keys()) if (index >= next.index) places.delete(index);
        if (places.size > PLACES_KEPT) places.delete([...places.keys()].reduce((far, one) => (Math.abs(one - next.index) > Math.abs(far - next.index) ? one : far)));
        last = next;
      });
      return () => {
        stopFollowing();
        held?.stop();
      };
    },
    /** Says that a screen of the present entry was drawn: a new one opens at its top, one gone back to where it was left. */
    drawn(view: StandingView = LIST): void {
      const { path, index } = entry();
      if (standing?.path === path && standing.view.key === view.key) {
        // A new form that was saved has its record now, whose row is in sight once the form is closed.
        standing = { path, view };
        return;
      }
      const before = standing;
      const left = placeOf(path, view.key, index);
      standing = { path, view };
      held?.stop();
      const column = region();
      // The first screen stands at its top by itself, and may have opened at a field of its own.
      if (!column || !before) return;
      stand(column, left, view.key === LIST.key && before.path === path ? before.view.recordId : undefined);
    },
  };
}

/** What a page and the region its screens stand in say to each other. */
interface Said {
  /** What stands in the region, said by the page that draws it and read by the region's places. */
  view: StandingView;
  drawn?: () => void;
  /** The trees that stand now, each told of a row to bring in sight. */
  readonly trees: Set<(recordId: string) => void>;
}
const VIEWS = new WeakMap<object, Said>();

function viewOf(history: object): Said {
  const known = VIEWS.get(history);
  if (known) return known;
  const made: Said = { view: LIST, trees: new Set() };
  VIEWS.set(history, made);
  return made;
}

/**
 * Says what of a page stands in the region that scrolls, for a page that draws a record or a form in its list's place.
 * Without it the region cannot tell the two apart, since both are one path.
 *
 * <p>It is told through the router and not through a context: a console may draw the screen outside the shell and only
 * place it into the shell's column.
 *
 * @param key names what stands in the list's place, or is empty while the list stands
 * @param recordId the record it was opened on
 */
export function useStandingView(key: string, recordId?: string): void {
  // A mockup may draw a page with no router, whose types say that there always is one.
  const router = useRouter({ warn: false }) as ReturnType<typeof useRouter> | undefined;
  const history = router?.history;
  useLayoutEffect(() => {
    if (!history) return;
    const said = viewOf(history);
    said.view = { key, recordId };
    said.drawn?.();
    return () => {
      said.view = LIST;
    };
  }, [history, key, recordId]);
}

/**
 * The record whose row a tree is to have in sight: the one that is open beside it, the one that stood in its place until
 * it was drawn, or the last one a form or a dialog saved ({@link useShowSavedRow}).
 */
export function useRowInSight(activeRowId: string | null | undefined): string | undefined {
  const router = useRouter({ warn: false }) as ReturnType<typeof useRouter> | undefined;
  const history = router?.history;
  // Read as the tree is drawn: the page says what stands there only after that.
  const [row, setRow] = useState(() => activeRowId ?? (history ? VIEWS.get(history)?.view.recordId : undefined));
  const [active, setActive] = useState(activeRowId);
  if (active !== activeRowId) {
    setActive(activeRowId);
    // A record that closes is the one the reader is at, whichever was moved beside it meanwhile.
    const at = activeRowId ?? active;
    if (at) setRow(at);
  }
  useLayoutEffect(() => {
    if (!history) return;
    const { trees } = viewOf(history);
    trees.add(setRow);
    return () => void trees.delete(setRow);
  }, [history]);
  return row;
}

/**
 * Answers how to say which record was just saved, for a form or a dialog that closes to the list or the tree and not to
 * that record. A list or a tree the form had taken the place of comes back with that row in sight, and a tree that stands
 * beside the form unfolds the way to the row and scrolls to it; a list beside the form is not moved to it. A form says
 * it before it closes. A record that opens once it was saved needs no word, and `useRecordTreeMoves` says it of the row it
 * moves.
 */
export function useShowSavedRow(): (recordId: string) => void {
  const router = useRouter({ warn: false }) as ReturnType<typeof useRouter> | undefined;
  const history = router?.history;
  return useCallback(
    (recordId) => {
      if (!history) return;
      const said = viewOf(history);
      if (said.view.key !== LIST.key) {
        said.view = { key: said.view.key, recordId };
        said.drawn?.();
      }
      for (const show of said.trees) show(recordId);
    },
    [history],
  );
}

/**
 * Opens each screen at its top, and a screen the reader goes back to where it was left.
 *
 * <p>The region that scrolls stays while the screens in it change, so a screen opened from the menu was drawn
 * as far down as the one before it had been read. The router's own `scrollRestoration` does not serve such a
 * region: it moves once, as the screen is drawn, when a screen that still reads its records is too short to
 * reach the place, and where any other element of the screen was scrolled it leaves the region as it stood.
 *
 * <p>An area of a screen that scrolls by itself is kept with it once it is named: the kit's lanes and stage board name
 * their own, and a screen names a box of its own with the attribute `data-scroll-place`.
 *
 * <p>It is a layout effect of the commit that draws the screen, so a form that opens at a field, which it does in
 * an effect, has the last word. Drawn as a part of its own, so a column shown without a router does without it.
 */
export function ScrollPlaces({ region }: { readonly region: RefObject<HTMLElement | null> }) {
  const { history } = useRouter();
  const screen = useRouterState({ select: (state) => state.matches.at(-1)?.pathname });
  useLayoutEffect(() => {
    const places = createScrollPlaces(history, () => region.current);
    const said = viewOf(history);
    const drawn = () => places.drawn(said.view);
    said.drawn = drawn;
    const stop = places.follow();
    return () => {
      stop();
      if (said.drawn === drawn) said.drawn = undefined;
    };
  }, [history, region]);
  useLayoutEffect(() => {
    if (screen !== undefined) viewOf(history).drawn?.();
  }, [history, screen]);
  return null;
}
