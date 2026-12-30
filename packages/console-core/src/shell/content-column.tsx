import { type ReactNode, type RefObject, useRef } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { Stack, useOpenedScreen, useScreenFocus } from "@simplix-react/ui";

import { RESTING_ROOM, useScrollEndRoom } from "../layout";
import { ConsolePageHeader } from "./page-header";
import { ScrollPlaces } from "./scroll-places";
import { SelfAccessNotice } from "./self-access-notice";
import { useConsoleOnAPhone } from "./phone-window";
import { CONSOLE_CONTENT_ID } from "./skip-to-content";
import { contentColumnBodyStyle, contentColumnStyle } from "./content-column.style";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

/** Props for {@link ConsoleContentColumn}. */
export interface ConsoleContentColumnProps {
  /** The routed screen, drawn under the header this column already carries. */
  readonly children: ReactNode;
}

/** Hands the focus to each screen that is opened. A part of its own, so a column shown without a router does without it. */
function OpenedScreen({ region }: { readonly region: RefObject<HTMLElement | null> }) {
  useOpenedScreen(region, useRouterState({ select: (state) => state.matches.at(-1)?.pathname }));
  return null;
}

/**
 * The part of the window a screen is drawn in — the region that scrolls, and the measure it
 * scrolls inside.
 *
 * <p><b>Three shapes that have to agree, so they are said once.</b> The scroll belongs here rather
 * than to the screen, because the chrome around it is pinned to the window and only this region
 * may move; the column is capped and centred, so a screen on a wide monitor is read across a
 * measure rather than across a metre; and the foot of the region carries the room the last card
 * needs.
 *
 * <p><b>The room is a spacer and not padding.</b> Neither a scroll container's own bottom padding
 * nor an overflowing flex item's is counted in what there is to scroll, so a long page ends flush
 * against the window and reads as cut off. An element is counted — and it takes no press, because
 * standing over the last row of a screen whose content reaches the fold it swallowed the page-size
 * control on the role list: the element is there, reads correctly and cannot be clicked, which is
 * the one kind of defect a screenshot cannot show.
 *
 * <p>How tall that spacer is answers to whether the region is scrolling ({@link useScrollEndRoom}),
 * because the shell is the height of the window: a fixed 40px comes out of whatever shares that
 * height, and on a screen with a detail open — where nothing scrolls — that is the panel being made
 * shorter to leave a band of nothing over the status strip.
 *
 * <p>The region stays while the screens in it change, so it says itself where a screen opens
 * ({@link ScrollPlaces}): at its top, and where it was left on the way back. For the same reason it
 * keeps the focus (`useScreenFocus`): what a command takes away with the control that held it hands
 * the focus to what stands in its place, whatever screen it was on. A screen that is opened takes it on its heading
 * (`useOpenedScreen`).
 *
 * <p><b>What wraps it is the caller's</b>: a console puts the notice registry around it, an app
 * with no menu column puts the page-header store there. Both are context and draw no box, so
 * neither belongs inside this one.
 */
export function ConsoleContentColumn({ children }: ConsoleContentColumnProps) {
  // The region measures itself, so neither shell holds a ref to hand it — and neither has to
  // remember to call the hook above whatever early return its own layout needs.
  const content = useRef<HTMLElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const room = useScrollEndRoom(content, spacer);
  useScreenFocus(content);
  // A phone has no status strip to keep clear of: where nothing scrolls the screen ends at the foot
  // of the window, and the spacer with the gap before it left a 28px band under a record's footer
  // (user request of 2026-12-17). It is hidden and not taken out of the tree: an element that comes
  // and goes is a change of the content the room is judged by, and the judgement answered itself.
  const phone = useConsoleOnAPhone();
  // A mockup may draw the column with no router, whose types say that there always is one.
  const router = useRouter({ warn: false }) as ReturnType<typeof useRouter> | undefined;

  return (
    // The scroll owner is a `<main>` rather than a `div`, and `Stack` renders a `div` and takes no
    // element override; the column's measure has no prop on `Stack`; and the spacer is a bare box
    // whose height is a computed class. All three are this component's own vocabulary, which is
    // what it exists to hold.
    <main
      ref={content}
      id={CONSOLE_CONTENT_ID}
      className="flex flex-col flex-1 min-h-0 overflow-auto [scrollbar-gutter:stable]"
      {...slotAttributes(contentColumnStyle, {})}
    >
      <Stack
        flex
        className="max-w-screen-2xl w-full"
        {...partAttributes(contentColumnBodyStyle, {})}
      >
        <ConsolePageHeader />
        {/* The permissions every gated control depends on: a failed read is told above the screen it empties. */}
        <SelfAccessNotice />
        {children}
        <div ref={spacer} aria-hidden hidden={phone && room === RESTING_ROOM} className={`${room} shrink-0 pointer-events-none`} />
      </Stack>
      {router ? (
        <>
          <ScrollPlaces region={content} />
          <OpenedScreen region={content} />
        </>
      ) : null}
    </main>
  );
}
