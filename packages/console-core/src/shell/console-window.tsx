import type { ReactNode } from "react";
import { Flex } from "@simplix-react/ui";
import { partAttributes } from "@simplix-react/ui/design";

import { useErrorsLeaveWithRoute } from "../error/errors-of-route";
import { consoleWindowBodyStyle, consoleWindowStyle } from "./console-window.style";
import { SkipToContent } from "./skip-to-content";

/** Props for {@link ConsoleWindow}. */
export interface ConsoleWindowProps {
  /** The bands of chrome and the screen between them, stacked from the top of the window down. */
  readonly children: ReactNode;
}

/**
 * The outermost box of a console — exactly the viewport tall, painting the app's own ground.
 *
 * <p><b>Both are measurements rather than a look.</b> A shell that sizes to its content scrolls the
 * whole console, so the bands of chrome leave the edges they are pinned to and the strip at the
 * foot goes wherever the longest screen puts it; and the ground has to be painted here because
 * every band above and below the content is drawn against it.
 *
 * <p><b>It takes no props beyond what it holds</b>, which is the reason it is one component rather
 * than three. Nothing about the window differs between a console with a menu column, one without,
 * and one on a phone — written out per shell it was the same two classes three times, and the
 * next shell would have written them a fourth.
 *
 * <p>The errors of a route leave the error dialog with it ({@link useErrorsLeaveWithRoute}), and
 * the first Tab of the window offers the way past the chrome ({@link SkipToContent}).
 */
export function ConsoleWindow({ children }: ConsoleWindowProps) {
  useErrorsLeaveWithRoute();
  return (
    <Flex direction="column" gap="none" className="h-dvh" {...partAttributes(consoleWindowStyle, {})}>
      <SkipToContent />
      {children}
    </Flex>
  );
}

/** Props for {@link ConsoleWindowBody}. */
export interface ConsoleWindowBodyProps {
  /** The menu and the routed screen beside it. */
  readonly children: ReactNode;
  /** What floats over the body whatever screen is open (the calls that wait on somebody), placed against the body's own edges. */
  readonly overlay?: ReactNode;
}

/**
 * The window between its top bar and its status strip: the menu beside the routed screen. The box
 * is the one a floating part is placed in, so a stack in its corner ends under the top bar and
 * above the strip at whatever height the two are drawn.
 */
export function ConsoleWindowBody({ children, overlay }: ConsoleWindowBodyProps) {
  return (
    <Flex gap="none" flex overflow="hidden" {...partAttributes(consoleWindowBodyStyle, {})}>
      {children}
      {overlay}
    </Flex>
  );
}
