import { useEffect, type RefObject } from "react";

/** A control the reader types in; a button that has the focus is not brought back. */
const TYPED_IN = "input, textarea, [contenteditable='true'], [role='combobox']";

/**
 * Brings the field being typed in back into sight when the window changes its size.
 *
 * <p>A phone turned on its side leaves a form a third of its height, and the field the reader is in
 * can then lie under the form's footer. The browser scrolls a field into sight when it takes the
 * focus, and not when the room around it shrinks.
 *
 * @param within an element inside the scrolling body of the form
 */
export function useFocusedFieldInSight(within: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    let frame = 0;
    // Two frames: the form is laid out for the new width first, and its fields may change rows.
    const bring = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          const body = within.current?.closest<HTMLElement>("[data-crud-slot=body]");
          const field = document.activeElement;
          if (body && field instanceof HTMLElement && field.matches(TYPED_IN) && body.contains(field)) field.scrollIntoView({ block: "nearest" });
        });
      });
    };
    window.addEventListener("resize", bring);
    return () => {
      window.removeEventListener("resize", bring);
      cancelAnimationFrame(frame);
    };
  }, [within]);
}
