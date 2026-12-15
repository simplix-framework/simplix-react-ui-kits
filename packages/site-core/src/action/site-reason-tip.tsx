import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { slotAttributes } from "@simplix-react/ui/design";

import { siteReasonTipArrowStyle, siteReasonTipIconStyle, siteReasonTipStyle } from "./site-action.style";

/** How long a pressed reason stays up, unless the action is pressed again. */
export const REASON_PINNED_MS = 3000;

/** The room kept between the reason and the action, and between the reason and the window's edge. */
const GAP = 10;
const EDGE = 16;

/** Where the reason stands: its side of the action, its box and where its point meets the action. */
interface Placement {
  readonly side: "top" | "bottom";
  readonly top: number;
  readonly left: number;
  readonly arrow: number;
}

/**
 * Whether a refused action shows its reason: open while the pointer is over it or it holds the
 * focus, and for {@link REASON_PINNED_MS} after a press, which a second press ends.
 */
export function useReasonTip() {
  const [over, setOver] = useState(false);
  const [pinned, setPinned] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    open: over || pinned,
    enter: () => setOver(true),
    leave: () => setOver(false),
    press: () => {
      clearTimeout(timer.current);
      if (pinned) {
        setPinned(false);
        return;
      }
      setPinned(true);
      timer.current = setTimeout(() => setPinned(false), REASON_PINNED_MS);
    },
  };
}

/**
 * The reason a refused action cannot run, drawn over the page beside it. It is fixed to the window
 * and placed from the action's box, above it unless there is no room there, so it moves nothing in
 * the page around the action. It is hidden from a screen reader, which reads the same reason as the
 * action's description.
 */
export function SiteReasonTip({ anchor, open, children }: { readonly anchor: RefObject<HTMLElement | null>; readonly open: boolean; readonly children: ReactNode }) {
  const tip = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  useLayoutEffect(() => {
    if (!open) {
      setPlacement(null);
      return undefined;
    }
    const place = () => {
      const target = anchor.current?.getBoundingClientRect();
      const box = tip.current?.getBoundingClientRect();
      if (!target || !box) return;
      const view = anchor.current?.ownerDocument.documentElement.clientWidth ?? window.innerWidth;
      const side = target.top - GAP - box.height >= EDGE ? "top" : "bottom";
      const top = side === "top" ? target.top - GAP - box.height : target.bottom + GAP;
      const centre = target.left + target.width / 2;
      const left = Math.min(Math.max(centre - box.width / 2, EDGE), Math.max(view - EDGE - box.width, EDGE));
      setPlacement({ side, top, left, arrow: Math.min(Math.max(centre - left, 14), box.width - 14) });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [anchor, open]);
  if (!open) return null;
  const side = placement?.side ?? "top";
  return createPortal(
    <div
      ref={tip}
      aria-hidden
      {...slotAttributes(siteReasonTipStyle, { side })}
      style={{ top: placement?.top ?? 0, left: placement?.left ?? 0, visibility: placement ? "visible" : "hidden" }}
    >
      <svg {...slotAttributes(siteReasonTipIconStyle, {})} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </svg>
      <span>{children}</span>
      <span {...slotAttributes(siteReasonTipArrowStyle, { side })} style={{ left: (placement?.arrow ?? 0) - 5 }} />
    </div>,
    anchor.current?.ownerDocument.body ?? document.body,
  );
}
