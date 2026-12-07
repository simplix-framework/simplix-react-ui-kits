import { forwardRef, type ComponentPropsWithoutRef, type ComponentType } from "react";
import { Button, cn, STATUS_TONES, type StatusTone } from "@simplix-react/ui";

/** Props for {@link NoticeControlButton}: a button's own props, without the variant, size and tone it fixes. */
export interface NoticeControlButtonProps extends Omit<ComponentPropsWithoutRef<typeof Button>, "variant" | "size" | "tone"> {
  /** The glyph, drawn at the control's one size. */
  readonly icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** The status tone the glyph is tinted with; left out, the glyph takes the button's own colour. */
  readonly tint?: StatusTone;
}

/**
 * A glyph control that says 「there is more to read here」 beside the text it is about: the page
 * header's control for a kind of notice, and the button beside a field's name that explains the
 * field. One declaration, so the two cannot be drawn apart.
 *
 * <p>A tinted control is one whose glyph takes a status tone: the header's control of a kind with a
 * card put away, a field's control while its field shows an error. The button stays as it is; only
 * the glyph changes colour, so the tint reads as the state of what is behind it.
 *
 * <p>Forwards its ref and props so a `DropdownMenuTrigger asChild` or `PopoverTrigger asChild` can
 * clone it. Children are drawn under the glyph (the header's pulse).
 */
export const NoticeControlButton = forwardRef<HTMLButtonElement, NoticeControlButtonProps>(function NoticeControlButton(
  { icon: Icon, tint, className, children, ...props },
  ref,
) {
  return (
    <Button ref={ref} type="button" variant="ghost" size="icon-sm" className={cn("relative", className)} {...props}>
      {children}
      <Icon className={cn("relative size-4", tint && STATUS_TONES[tint].icon)} aria-hidden />
    </Button>
  );
});
