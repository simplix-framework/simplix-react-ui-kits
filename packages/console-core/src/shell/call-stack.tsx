import type { ReactNode } from "react";
import { BellRingIcon, CircleCheckIcon, ClockIcon, MapPinIcon, UserCheckIcon, XIcon } from "lucide-react";
import { Button, StatusBadge } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import {
  callCardActionStyle,
  callCardFactStyle,
  callCardHeadEndStyle,
  callCardHeadStyle,
  callCardStatusStyle,
  callCardStyle,
  callCardTitleStyle,
  callStackFootStyle,
  callStackListStyle,
  callStackStyle,
} from "./call-stack.style";

/** One call somebody waits on, as the stack draws it. */
export interface ConsoleCall {
  readonly key: string;
  /** What kind of call it is, the card's head line. */
  readonly kind: string;
  /** Who calls: the name the card is read by. */
  readonly title: string;
  /** Where the caller is; the line is left out when absent. */
  readonly place?: string;
  /** Since when the call waits, as the caller words it. */
  readonly since?: string;
  /** A count beside the head line (the caller pressed again), drawn as a badge. */
  readonly badge?: string;
  /**
   * The press that answers the call. Given, the card is a call that waits; absent, the card says
   * the call has its answer, in the words of {@link ConsoleCall.answered}.
   */
  readonly answer?: { readonly label: string; readonly onClick: () => void; readonly pending?: boolean };
  /** Who answers, for a call that has its answer. */
  readonly answered?: string;
  /** Puts the card away on this screen; the call itself stays as it is. Absent, the card has no such control. */
  readonly dismiss?: { readonly label: string; readonly onClick: () => void };
  /** Controls the console adds to the card, drawn in the card's head left of the dismiss control. Absent, the head is as it is without them. */
  readonly controls?: ReactNode;
}

/** Props for {@link ConsoleCallStack}. */
export interface ConsoleCallStackProps {
  /** What the region is called for a screen reader. */
  readonly label: string;
  /** The calls, in the order they are stacked from the top. */
  readonly calls: readonly ConsoleCall[];
  /** A line under the cards about the calls themselves (their sound is held back), with the press that settles it. */
  readonly foot?: { readonly icon?: ReactNode; readonly text: string; readonly action: { readonly label: string; readonly onClick: () => void } };
  /**
   * What of the menu column the stack stands clear of. A console that holds its search at the foot
   * of the menu ({@link ConsoleMenuSearch}) passes `menuSearch`, and the lowest card ends above the
   * field; one whose menu also ends with its services ({@link ConsoleServiceLinks}) passes
   * `menuSearchAndServices`. Absent, the stack reaches the foot of the body.
   */
  readonly clears?: "menuSearch" | "menuSearchAndServices";
}

/**
 * The calls that wait on somebody at this console, stacked over every screen in the bottom left
 * corner of the window's body ({@link ConsoleWindowBody}, or the phone shell's `overlay`).
 *
 * <p>The corner is the one no screen uses (a menu column that ends with its search is cleared
 * through `clears`): the top right holds a page's primary action and a
 * panel's close control, the bottom right the outcome messages and the footers of forms. The stack
 * grows upward to the top of the body and scrolls its cards past that; nothing is hidden behind a
 * count, since a call nobody sees is a call nobody answers. A call that waits is drawn in the
 * warning tone with its answering press; one that has its answer says who answers, in the success
 * tone. With no call and no foot the stack draws nothing.
 */
export function ConsoleCallStack({ label, calls, foot, clears }: ConsoleCallStackProps) {
  if (calls.length === 0 && !foot) return null;
  return (
    <div role="region" aria-label={label} className="flex flex-col justify-end" {...slotAttributes(callStackStyle, { clears: clears ?? "none" })}>
      {calls.length > 0 ? (
        <div className="flex flex-col" {...slotAttributes(callStackListStyle, {})}>
          {calls.map((call) => (
            <CallCard key={call.key} call={call} />
          ))}
        </div>
      ) : null}
      {foot ? (
        <div role="status" className="flex items-center" {...slotAttributes(callStackFootStyle, {})}>
          {foot.icon}
          <span className="min-w-0 flex-1">{foot.text}</span>
          <Button type="button" size="xs" variant="outline" onClick={foot.action.onClick}>
            {foot.action.label}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function CallCard({ call }: { readonly call: ConsoleCall }) {
  const waiting = Boolean(call.answer);
  const tone = waiting ? "warning" : "success";
  const HeadIcon = waiting ? BellRingIcon : UserCheckIcon;
  return (
    <div role="article" aria-label={call.title} className="flex flex-col motion-safe:animate-in motion-safe:fade-in" {...slotAttributes(callCardStyle, { tone })}>
      <div className="flex items-center" {...slotAttributes(callCardHeadStyle, { tone })}>
        <HeadIcon aria-hidden className="size-3.5 shrink-0" />
        <span>{call.kind}</span>
        {call.badge || call.controls || call.dismiss ? (
          <span className="flex items-center" {...slotAttributes(callCardHeadEndStyle, {})}>
            {call.badge ? <StatusBadge tone="warning" label={call.badge} /> : null}
            {call.controls}
            {call.dismiss ? (
              <Button type="button" variant="ghost" size="icon-xs" aria-label={call.dismiss.label} title={call.dismiss.label} onClick={call.dismiss.onClick}>
                <XIcon aria-hidden className="size-3.5" />
              </Button>
            ) : null}
          </span>
        ) : null}
      </div>
      <span title={call.title} {...slotAttributes(callCardTitleStyle, {})}>
        {call.title}
      </span>
      {call.place ? (
        <span className="flex items-center" {...slotAttributes(callCardFactStyle, {})}>
          <MapPinIcon aria-hidden className="size-3 shrink-0" />
          <span className="truncate">{call.place}</span>
        </span>
      ) : null}
      {call.since ? (
        <span className="flex items-center" {...slotAttributes(callCardFactStyle, {})}>
          <ClockIcon aria-hidden className="size-3 shrink-0" />
          <span className="truncate">{call.since}</span>
        </span>
      ) : null}
      {call.answer ? (
        <div className="flex justify-end" {...slotAttributes(callCardActionStyle, {})}>
          <Button type="button" size="sm" loading={call.answer.pending} onClick={call.answer.onClick}>
            {call.answer.label}
          </Button>
        </div>
      ) : call.answered ? (
        <span role="status" className="flex items-center" {...slotAttributes(callCardStatusStyle, {})}>
          <CircleCheckIcon aria-hidden className="size-4 shrink-0" />
          {call.answered}
        </span>
      ) : null}
    </div>
  );
}
