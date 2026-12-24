import { type RefObject, useEffect, useState } from "react";

/** Room under the last card while the region scrolls. */
const ROOM = "h-10";

/** What is left when it does not, so the content does not sit on the status strip. */
export const RESTING_ROOM = "h-2";
const RESTING = RESTING_ROOM;

/**
 * An overflow of this many px or fewer is none. A panel that enters is drawn a few px low until it
 * has risen into place, and those px lie past the foot of a region its content fills.
 */
const SLACK = 8;

/**
 * How far the region would overflow with no room under its last card: what it overflows by, less
 * what the spacer and the gap before it take. Negative where the spacer fits in the space left.
 *
 * @param region the scrolling region
 * @param spacer the element that holds the room; one that is not drawn takes nothing
 */
export function overflowWithoutRoom(region: HTMLElement, spacer: HTMLElement | null): number {
  const column = spacer?.parentElement;
  const taken = spacer && column && spacer.getClientRects().length > 0 ? spacer.offsetHeight + (Number.parseFloat(getComputedStyle(column).rowGap) || 0) : 0;
  return region.scrollHeight - region.clientHeight - taken;
}

/**
 * How much room to leave under a scrolling region's last card.
 *
 * <p><b>The room is only room while something scrolls.</b> A console shell is the height of the
 * window, so a fixed spacer at the foot of the scrolling region is taken out of whatever shares
 * that height — and where the page is not scrolling, that is a detail panel made 40px shorter to
 * leave a band of nothing above the status strip. Measured on a detail screen at 1440×1200 the
 * band came to 63px, of which the spacer was 40 and the scroll it exists to finish did not exist:
 * `scrollHeight` and `clientHeight` were both 1087.
 *
 * <p><b>Why an element rather than padding.</b> Neither a scroll container's own bottom padding
 * nor an overflowing flex item's is counted in what there is to scroll, so a long page ends flush
 * against the window and reads as cut off. An element is counted, which is why the room is a
 * spacer at all and why this returns a height for one rather than a padding value.
 *
 * <p><b>Why it settles.</b> A spacer whose presence decides whether the region overflows switches
 * itself off and back on forever, unless the room it decides is no part of what it is decided by.
 * Two rules keep it out:
 * <ul>
 * <li>The verdict is read off the overflow <i>without the room</i> ({@link overflowWithoutRoom}). In
 * a column, content that cannot shrink overflows by exactly the room less when the room goes, and
 * content that shrinks for the room does not overflow with it nor without it, so every room gives
 * the same verdict.</li>
 * <li>The hook's own change starts no measurement. The spacer stays in the tree and only its height
 * or its `display` changes, which the observers (added and removed elements, the boxes of the region
 * and of the column that fills it) do not report.</li>
 * </ul>
 * What draws content outside the flow (an entrance, which is moved and not laid out) can still make
 * an overflow come and go by itself. One of a few px is not taken for scrolling, a larger one is
 * judged again when its animation ends, and there is one measurement in a frame at most, so a frame
 * is always left to draw the animation in.
 *
 * @param ref the scrolling region — the shell's `main`
 * @param spacer the element at the foot of that region the returned height is given to. It stays in
 *   the tree whatever the room: a caller that wants none at rest hides it
 * @returns the height class for the spacer
 */
export function useScrollEndRoom(ref: RefObject<HTMLElement | null>, spacer: RefObject<HTMLElement | null>): string {
  const [room, setRoom] = useState<string>(ROOM);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      setRoom(overflowWithoutRoom(el, spacer.current) > SLACK ? ROOM : RESTING);
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };
    measure();

    // The region's own box and what it holds: a list that grows by a page, a detail that opens
    // beside it, a banner that appears. Observing the region alone reports none of those, because
    // the region's own height never changes — the shell fixed it.
    const boxes = new ResizeObserver(schedule);
    boxes.observe(el);
    for (const child of Array.from(el.children)) boxes.observe(child);

    // A route change replaces what is inside without resizing anything the observer above holds,
    // so the room would stay at whatever the previous screen needed.
    const tree = new MutationObserver(schedule);
    tree.observe(el, { childList: true, subtree: true });

    // What an animation moved past the foot is back in place once it ends, and nothing else says so.
    const ends = ["animationend", "animationcancel", "transitionend"] as const;
    for (const end of ends) el.addEventListener(end, schedule);

    return () => {
      boxes.disconnect();
      tree.disconnect();
      for (const end of ends) el.removeEventListener(end, schedule);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [ref, spacer]);

  return room;
}
