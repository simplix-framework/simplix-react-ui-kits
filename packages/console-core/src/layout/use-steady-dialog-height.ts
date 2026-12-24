import { useLayoutEffect, type RefObject } from "react";

/** The least height of a window with tabs, so that most records never change it. */
const LEAST = "36rem";
/** The height a dialog keeps free of the window (`max-h-[calc(100dvh-2rem)]` of the dialog frame). */
const MOST = "100dvh - 2rem";

/**
 * Keeps the dialog around `region` from getting shorter while it is open, for a record or a form with
 * tabs.
 *
 * <p>A dialog is as tall as the tab it shows, and it stands in the middle of the window: a shorter tab
 * moved the tab strip, the close button and the footer away from under the pointer that had just
 * pressed one of them. The dialog starts no lower than {@link LEAST} and keeps the tallest height it has
 * had, up to the window; the tab's own body scrolls beyond that. The height of a tab nobody opened is
 * not known (its content is mounted, and read, when it is opened), so a taller tab still grows the
 * window once.
 *
 * <p>It settles: the height kept only grows, and keeping the height the dialog already has changes no
 * size. A new width starts over, since every tab wraps anew. Outside a dialog, and in a drawer or a
 * phone's dialog, which are as tall as the window, it changes nothing.
 */
export function useSteadyDialogHeight(region: RefObject<HTMLElement | null>, tabbed: boolean): void {
  useLayoutEffect(() => {
    const dialog = tabbed ? region.current?.closest<HTMLElement>('[role="dialog"]') : null;
    if (!dialog || typeof ResizeObserver === "undefined") return;
    let tallest = 0;
    let width = 0;
    const keep = () => {
      dialog.style.minHeight = `min(max(${tallest}px, ${LEAST}), ${MOST})`;
    };
    const measure = () => {
      if (dialog.offsetWidth !== width) {
        width = dialog.offsetWidth;
        tallest = 0;
        keep();
      }
      if (dialog.offsetHeight <= tallest) return;
      tallest = dialog.offsetHeight;
      keep();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(dialog);
    return () => {
      observer.disconnect();
      dialog.style.minHeight = "";
    };
  }, [region, tabbed]);
}
