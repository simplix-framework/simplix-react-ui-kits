import { type RefObject, useLayoutEffect, useRef } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";

/** The part of a router's history the places are kept by. */
interface ScreenHistory {
  readonly location: { readonly pathname: string; readonly state: object };
  subscribe(listener: (change: { readonly action: { readonly type: string } }) => void): () => void;
}

/** What a reader does to a page that settles where it stands: content that comes later moves it no more. */
const READER_ACTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * Where each screen of the history was left, in a region that outlives the screens it holds.
 *
 * <p>A place belongs to an entry of the history and lives in memory alone. Another address of one path (a
 * record opened beside its list, a tab, a filter) is one screen, and its entries keep one place each.
 */
export function createScrollPlaces(history: ScreenHistory, region: () => HTMLElement | null) {
  const entry = () => ({ path: history.location.pathname, index: (history.location.state as { __TSR_index?: number }).__TSR_index ?? 0 });
  const places = new Map<number, { readonly path: string; readonly top: number }>();
  let last = entry();
  /** The path of the screen that stands in the region. */
  let standing: string | undefined;
  /** A place its screen is still too short for. */
  let waiting: { readonly top: number; readonly stop: () => void } | undefined;

  const stand = (element: HTMLElement, top: number) => {
    const reached = () => {
      element.scrollTop = top;
      return element.scrollTop >= top - 1;
    };
    if (reached()) return;
    const grown = new MutationObserver(() => {
      if (reached()) stop();
    });
    const stop = () => {
      grown.disconnect();
      for (const act of READER_ACTS) window.removeEventListener(act, stop, true);
      waiting = undefined;
    };
    grown.observe(element, { childList: true, subtree: true, characterData: true });
    for (const act of READER_ACTS) window.addEventListener(act, stop, { capture: true, passive: true });
    waiting = { top, stop };
  };

  return {
    /** Keeps the place of each entry the reader leaves. Answers how to stop. */
    follow(): () => void {
      last = entry();
      const stopFollowing = history.subscribe(({ action }) => {
        const next = entry();
        // The address moves on before the screen goes away. One that was never drawn leaves no place.
        if (last.path === standing) places.set(last.index, { path: last.path, top: waiting?.top ?? region()?.scrollTop ?? 0 });
        // A new entry drops the ones the reader had gone back from.
        if (action.type === "PUSH") for (const index of places.keys()) if (index >= next.index) places.delete(index);
        last = next;
      });
      return () => {
        stopFollowing();
        waiting?.stop();
      };
    },
    /** Says that the screen of the present entry was drawn: a new one opens at its top, one gone back to where it was left. */
    drawn(): void {
      const { path, index } = entry();
      const first = standing === undefined;
      if (path === standing) return;
      standing = path;
      waiting?.stop();
      const element = region();
      const left = places.get(index);
      // The first screen stands at its top by itself, and may have opened at a field of its own.
      if (element && !first) stand(element, left?.path === path ? left.top : 0);
    },
  };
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
  const places = useRef<ReturnType<typeof createScrollPlaces>>(undefined);
  useLayoutEffect(() => {
    places.current = createScrollPlaces(history, () => region.current);
    return places.current.follow();
  }, [history, region]);
  useLayoutEffect(() => {
    if (screen !== undefined) places.current?.drawn();
  }, [screen]);
  return null;
}
