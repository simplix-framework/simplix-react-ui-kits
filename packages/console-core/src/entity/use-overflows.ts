import { useEffect, useState, type RefObject } from "react";

/**
 * Whether a reading block's content is taller than its box: measured on mount, whenever `content`
 * changes and on every resize of the box, so the block is a tab stop (to scroll it from the
 * keyboard) only while there is something to scroll.
 */
export function useOverflows(ref: RefObject<HTMLElement | null>, content: unknown): boolean {
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    // One pixel of slack: fractional layout leaves scrollHeight a subpixel past the box.
    const measure = () => setOverflow(box.scrollHeight > box.clientHeight + 1);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(box);
    return () => observer?.disconnect();
  }, [ref, content]);
  return overflow;
}
