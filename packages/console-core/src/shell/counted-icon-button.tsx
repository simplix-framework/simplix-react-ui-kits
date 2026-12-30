import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Badge, Button } from "@simplix-react/ui";
import { partAttributes } from "@simplix-react/ui/design";
import { countedButtonStyle, countedCountStyle } from "./counted-icon-button.style";

/** Props for {@link CountedIconButton}. */
export interface CountedIconButtonProps extends Omit<ComponentPropsWithoutRef<"button">, "children" | "className" | "aria-label" | "onClick"> {
  /** How many are waiting. At zero the count is not drawn at all. */
  readonly count: number;
  /**
   * Whether the count is only a part of what waits, since some of it could not be read. The badge then
   * reads 「3+」, and 「?」 where nothing of it was read, so a part is not taken for the whole nor an
   * unread count for none. The control's `label` says the same in words.
   */
  readonly partial?: boolean;
  /** What the control is called, for a reader who is not looking at the glyph. */
  readonly label: string;
  /** What pressing it does; left to the trigger of an overlay it is drawn as. */
  readonly onClick?: ComponentPropsWithoutRef<"button">["onClick"];
  /** The glyph. */
  readonly children: ReactNode;
}

/**
 * What the badge of a count writes: the count, with a 「+」 while it is only a part of the whole, a
 * 「?」 while nothing of it could be read, and nothing at all for a zero that is known.
 */
export function countBadgeText(count: number, partial = false): string | undefined {
  if (count > 0) return partial ? `${count}+` : String(count);
  return partial ? "?" : undefined;
}

/**
 * A glyph button with a count pinned to its corner.
 *
 * <p><b>It is one component because the pair cannot be split.</b> A pinned count needs a positioned
 * ancestor and an offset measured against it, and neither `Button` nor `Badge` names either - so
 * written at the call site the two halves sit on different elements with nothing saying they belong
 * together. Either half can then be edited alone: drop the positioning and the count leaves for the
 * corner of the window, change the button's size and the offset is measured against a box it was
 * not chosen for, and neither shows up in a build.
 *
 * <p><b>The chrome's own shape is not a prop.</b> The button is quiet and glyph-sized and the count
 * is destructive-red, because a count pinned to a mark in the chrome means 「this is waiting for
 * you」; a caller that wanted another shape would be asking for a different control.
 *
 * <p>It takes what the trigger of an overlay hands its child (`asChild`), the ref included, so it
 * is the button that says that something opened, and the one the focus comes back to.
 */
export const CountedIconButton = forwardRef<HTMLButtonElement, CountedIconButtonProps>(({ count, partial = false, label, children, ...rest }, ref) => {
  const badge = countBadgeText(count, partial);
  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon-sm"
      {...rest}
      aria-label={label}
      className="relative"
      {...partAttributes(countedButtonStyle, {})}
    >
      {children}
      {badge && (
        // Keyed by the count, so a new arrival remounts the badge and it pops in again.
        <Badge
          key={badge}
          variant="destructive"
          size="sm"
          rounded="full"
          className="absolute animate-in fade-in-0 slide-in-from-bottom-1"
          {...partAttributes(countedCountStyle, {})}
        >
          {badge}
        </Badge>
      )}
    </Button>
  );
});

CountedIconButton.displayName = "CountedIconButton";
