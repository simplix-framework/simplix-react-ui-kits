import { type RefObject, useLayoutEffect } from "react";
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

/** What a reader does to a page that settles where it stands: content that comes later moves it no more. */
const READER_ACTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * How long in ms a screen the reader comes back to is held at its place once it reached it. The page's header is
 * drawn after the screen and pushes it down, and a list whose record was saved is read again, which moves its rows.
 */
const HELD_FOR = 1_000;

/**
 * The box that scrolls what stands in the column. The column scrolls itself, except where a stylesheet takes its
 * scrolling away and leaves it to the shell around it, as a phone does under the pinned actions of a record.
 */
function scrollerOf(column: HTMLElement | null): HTMLElement | null {
  const scrolls = (one: HTMLElement) => ["auto", "scroll"].includes(getComputedStyle(one).overflowY);
  for (let one = column; one; one = one.parentElement) if (scrolls(one)) return one;
  return column;
}

/** The row of a record in the list that stands in the column: a table's and a card's share a test id, a tree has its own. */
function rowOf(column: HTMLElement | null, recordId: string): HTMLElement | undefined {
  const names = [`list-row-${recordId}`, `tree-row-${recordId}`];
  return [...(column?.querySelectorAll<HTMLElement>("[data-testid]") ?? [])].find((one) => names.includes(one.dataset.testid ?? ""));
}

/** Whether any of a row shows in the box that scrolls it. */
function showsIn(scroller: HTMLElement, row: HTMLElement): boolean {
  const [box, one] = [scroller.getBoundingClientRect(), row.getBoundingClientRect()];
  return one.bottom > box.top && one.top < box.bottom;
}

/**
 * Where each screen of the history was left, in a region that outlives the screens it holds.
 *
 * <p>A place belongs to an entry of the history and lives in memory alone. Another address of one path (a
 * record opened beside its list, a tab, a filter) is one screen, and its entries keep one place each.
 *
 * <p>A record that takes the list's place, as every record does on a phone, is a screen of its own: it opens at its
 * top, and the list it is closed to stands where it was left, whether the reader went back to it or a button opened it.
 */
export function createScrollPlaces(history: ScreenHistory, region: () => HTMLElement | null) {
  const entry = () => ({ path: history.location.pathname, index: (history.location.state as { __TSR_index?: number }).__TSR_index ?? 0 });
  const places = new Map<number, { readonly path: string; readonly view: string; readonly top: number }>();
  let last = entry();
  /** The screen that stands in the region. */
  let standing: { readonly path: string; readonly view: StandingView } | undefined;
  /** A place that is held: its screen is still too short for it, or was drawn a moment ago. */
  let held: { readonly top: () => number; readonly stop: () => void } | undefined;

  const topNow = () => scrollerOf(region())?.scrollTop ?? 0;

  const stand = (column: HTMLElement, left: number | undefined, recordId: string | undefined) => {
    const top = left ?? 0;
    let reached = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      const scroller = scrollerOf(column) ?? column;
      scroller.scrollTop = top;
      if (!reached && scroller.scrollTop >= top - 1) {
        reached = true;
        timer = setTimeout(() => stop(), HELD_FOR);
      }
      // The row may stand elsewhere by now: a save moved it, or no list was left to come back to. One that was
      // pressed while the edge of the region cut it stays cut, since the list stands as it was left.
      const row = recordId === undefined ? undefined : rowOf(column, recordId);
      if (row && !(left !== undefined && showsIn(scroller, row))) row.scrollIntoView?.({ block: "nearest" });
    };
    const redrawn = new MutationObserver(settle);
    const stop = () => {
      clearTimeout(timer);
      redrawn.disconnect();
      column.style.overflowAnchor = "";
      for (const act of READER_ACTS) window.removeEventListener(act, stop, true);
      held = undefined;
    };
    settle();
    // A new screen stands at its top by that alone, and a form in it may open at a field further down.
    if (top === 0 && recordId === undefined) return stop();
    // The browser would move the region by what is drawn above the rows, which the place already counts.
    column.style.overflowAnchor = "none";
    redrawn.observe(column, { childList: true, subtree: true, characterData: true });
    for (const act of READER_ACTS) window.addEventListener(act, stop, { capture: true, passive: true });
    held = { top: () => (reached ? topNow() : top), stop };
  };

  /** Where the screen of the present entry was left; `undefined` for one that is new. */
  const placeOf = (path: string, view: string, index: number): number | undefined => {
    const own = places.get(index);
    if (own?.path === path && own.view === view) return own.top;
    // A record is closed by an entry of its own, so the list it is closed to is an earlier one of the same path.
    if (view !== LIST.key || standing?.path !== path) return undefined;
    for (let at = index - 1; places.get(at)?.path === path; at--) if (places.get(at)?.view === view) return places.get(at)?.top;
    return undefined;
  };

  return {
    /** Keeps the place of each entry the reader leaves. Answers how to stop. */
    follow(): () => void {
      last = entry();
      const stopFollowing = history.subscribe(({ action }) => {
        const next = entry();
        // The address moves on before the screen goes away. One that was never drawn leaves no place.
        if (standing && last.path === standing.path) places.set(last.index, { path: last.path, view: standing.view.key, top: held?.top() ?? topNow() });
        // A new entry drops the ones the reader had gone back from.
        if (action.type === "PUSH") for (const index of places.keys()) if (index >= next.index) places.delete(index);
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
      if (standing?.path === path && standing.view.key === view.key) return;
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

/** What stands in the region of each router, said by the page that draws it and read by the region's places. */
const VIEWS = new WeakMap<object, { view: StandingView; drawn?: () => void }>();

function viewOf(history: object) {
  const known = VIEWS.get(history);
  if (known) return known;
  const made: { view: StandingView; drawn?: () => void } = { view: LIST };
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
 * Opens each screen at its top, and a screen the reader goes back to where it was left.
 *
 * <p>The region that scrolls stays while the screens in it change, so a screen opened from the menu was drawn
 * as far down as the one before it had been read. The router's own `scrollRestoration` does not serve such a
 * region: it moves once, as the screen is drawn, when a screen that still reads its records is too short to
 * reach the place, and where any other element of the screen was scrolled it leaves the region as it stood.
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
