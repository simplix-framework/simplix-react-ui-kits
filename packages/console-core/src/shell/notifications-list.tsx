import { useEffect, useRef, useState, type ReactNode } from "react";
import { BellIcon, BellOffIcon, CheckCheckIcon, ChevronRightIcon, ClipboardListIcon, InboxIcon, Trash2Icon } from "lucide-react";
import { Badge, Button } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import {
  notificationsAreaRowEndStyle,
  notificationsAreaRowStyle,
  notificationsBodyStyle,
  notificationsEmptyStyle,
  notificationsFootStyle,
  notificationsGroupStyle,
  notificationsHeadStyle,
  notificationsHeadTitleStyle,
  notificationsKindStyle,
  notificationsListStyle,
  notificationsMessageBodyStyle,
  notificationsMessageStyle,
  notificationsRemoveStyle,
  notificationsRuleStyle,
  notificationsSideStyle,
  notificationsTabCountStyle,
  notificationsTabStyle,
  notificationsTabsStyle,
  notificationsTitleStyle,
  notificationsUnreadStyle,
  notificationsUnreadWorkStyle,
} from "./notifications-list.style";

/** The colour a notification's kind mark is drawn in. */
export type NotificationTone = "info" | "success" | "warning" | "danger" | "neutral";

/** One destination of an area, with how many wait there. */
export interface NotificationAreaRow {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  /** What waits there, in a line under the name. */
  readonly description?: string;
  /** The mark of the destination, drawn in a round of its tone. */
  readonly icon?: ReactNode;
  readonly tone?: NotificationTone;
  /** Goes to the destination. */
  readonly onOpen: () => void;
}

/** An area of the console some work waits in, named as the menu names it. */
export interface NotificationArea {
  readonly key: string;
  readonly label: string;
  readonly rows: readonly NotificationAreaRow[];
}

/** One message addressed to the reader. */
export interface NotificationMessage {
  readonly key: string;
  readonly title: string;
  readonly body?: string;
  /** When it came, as the caller words it. */
  readonly at?: string;
  /** The day it came, as the caller words it (「오늘」): messages in a row with one day stand under one heading. */
  readonly group?: string;
  /** The mark of the message's kind, drawn in a round of its tone. */
  readonly icon?: ReactNode;
  readonly tone?: NotificationTone;
  /** Whether the reader has not opened it yet. */
  readonly unread?: boolean;
  /** Opens what the message is about. */
  readonly onOpen: () => void;
  /** Removes the message from the list; absent, it cannot be removed. */
  readonly remove?: { readonly label: string; readonly onClick: () => void };
}

/** A press the list offers, in the caller's words. */
export interface NotificationsPress {
  readonly label: string;
  readonly onClick: () => void;
}

/** What the list says while what it draws was not read, or not all of it. */
export interface NotificationsUnread {
  /** The sentence (「처리할 일을 불러오지 못했습니다.」). */
  readonly text: string;
  /** Reads again (「다시 시도」); absent while the read is still on its way. */
  readonly retry?: NotificationsPress;
}

/** A tab of the list: the messages received, or the work that waits. */
export type NotificationsTab = "messages" | "waiting";

/** The two tabs of the list: the messages received and the work that waits. */
export interface NotificationsTabs {
  /** What the tab strip chooses, for a screen reader. */
  readonly label: string;
  /** The messages' tab (「받은 알림」). */
  readonly messages: string;
  /** The waiting work's tab (「처리할 일」). */
  readonly waiting: string;
  /** What the messages' tab says when no message stands. */
  readonly messagesEmpty: string;
  /** What the waiting work's tab says when nothing waits. */
  readonly waitingEmpty: string;
}

/** Props for {@link ConsoleNotificationsList}. */
export interface ConsoleNotificationsListProps {
  /** The panel's name (「알림」), drawn in its head after the bell. */
  readonly title?: string;
  /** What the list says when nothing waits and no message stands. */
  readonly empty: string;
  /**
   * The work that waits, by area; a destination nothing waits at is not drawn, nor an area left with
   * none. `null` while it is read for the first time, where the tab writes no count.
   */
  readonly waiting?: readonly NotificationArea[] | null;
  /**
   * Set while the waiting work was not read, or not all of it: said over the rows that were read, in
   * the place of `waitingEmpty` where there are none, and the tab then writes no count.
   */
  readonly waitingUnread?: NotificationsUnread;
  /** The messages addressed to the reader, newest first. */
  readonly messages?: readonly NotificationMessage[];
  /**
   * Set while the messages were not read, or not again: said over the messages that stand, in the
   * place of `messagesEmpty` (`empty` without tabs) where there are none. The tab keeps its count,
   * which is a read of its own.
   */
  readonly messagesUnread?: NotificationsUnread;
  /** The press that settles every message at once (「모두 읽음」); absent where none is unread. */
  readonly settleAll?: NotificationsPress;
  /**
   * Splits the list into the messages and the waiting work, one tab each, the messages first. Absent,
   * the waiting work stands over the messages in one list.
   */
  readonly tabs?: NotificationsTabs;
  /**
   * The tab the list opens on until the reader picks one, for a press that names what it leads to (a
   * sentence that counts the waiting work). Absent, the messages lead, or the waiting work while no
   * message stands.
   */
  readonly openOn?: NotificationsTab;
  /** How many messages are unread, counted on the messages' tab; `null` while the count was not read, where the tab writes none. */
  readonly unread?: number | null;
  /** The press at the foot of the messages that opens every message received (「받은 알림 전체 보기」). */
  readonly showAll?: NotificationsPress;
}

/**
 * The press that settles every message at once (「모두 읽음」): an outlined button with its mark, so
 * it reads as a press and not as a line of text.
 */
export function ConsoleNotificationsSettleAll({ settleAll }: { readonly settleAll: NotificationsPress }) {
  return (
    <Button type="button" size="xs" variant="outline" onClick={settleAll.onClick}>
      <CheckCheckIcon aria-hidden className="size-3.5" />
      {settleAll.label}
    </Button>
  );
}

/** The count as the list writes it: capped, so one busy destination does not widen every row. */
function shownCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/** The areas with something waiting, each with only the destinations that hold it. */
export function waitingAreas(waiting: readonly NotificationArea[] | null | undefined): NotificationArea[] {
  return (waiting ?? []).map((area) => ({ ...area, rows: area.rows.filter((row) => row.count > 0) })).filter((area) => area.rows.length > 0);
}

/** What the list says of work or messages it did not read, with the press that reads them again. */
export function NotificationsUnreadLine({ unread }: { readonly unread: NotificationsUnread }) {
  return (
    <div role="status" className="flex items-center justify-between" {...slotAttributes(notificationsUnreadWorkStyle, {})}>
      <span className="min-w-0">{unread.text}</span>
      {unread.retry ? (
        <Button type="button" size="xs" variant="outline" onClick={unread.retry.onClick}>
          {unread.retry.label}
        </Button>
      ) : null}
    </div>
  );
}

/** What the list says where nothing stands, under a struck bell. */
function NotificationsEmpty({ text }: { readonly text: string }) {
  return (
    <div className="flex flex-col items-center" {...slotAttributes(notificationsEmptyStyle, {})}>
      <BellOffIcon aria-hidden className="size-5" />
      <p>{text}</p>
    </div>
  );
}

/** The work that waits, a row per destination, grouped by area for a screen reader. */
function WaitingRows({ areas }: { readonly areas: readonly NotificationArea[] }) {
  return areas.map((area) => (
    // The area is the group's name for a screen reader alone: a destination's own name says where
    // it leads, and a line per area cost a row of the panel (user request of 2026-12-15).
    <div key={area.key} role="group" aria-label={area.label} className="flex flex-col">
      {area.rows.map((row) => (
        <button key={row.key} type="button" className="flex w-full items-center" onClick={row.onOpen} {...slotAttributes(notificationsAreaRowStyle, {})}>
          {row.icon ? (
            <span aria-hidden className="flex shrink-0 items-center justify-center" {...slotAttributes(notificationsKindStyle, { tone: row.tone ?? "neutral" })}>
              {row.icon}
            </span>
          ) : null}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate">{row.label}</span>
            {row.description ? <span className="truncate" {...slotAttributes(notificationsBodyStyle, {})}>{row.description}</span> : null}
          </span>
          <span className="flex shrink-0 items-center" {...slotAttributes(notificationsAreaRowEndStyle, {})}>
            <Badge variant="destructive">{shownCount(row.count)}</Badge>
            <ChevronRightIcon aria-hidden />
          </span>
        </button>
      ))}
    </div>
  ));
}

/**
 * The messages, newest first: a heading over each day, the kind's mark with a dot on its corner while
 * unread, a title strong while unread, the body under it, and the time at the end, in the row's middle. A message that can be
 * removed carries its own removing press at its end. The press that settles every message stands at
 * the end of the first heading, right over the list, so it costs no line of its own; messages with
 * no day give it a line of its own. A title and a body are cut at two lines, except where the list is the place they are
 * read in (`whole`). The message the reader came for (`shown`, its key) is marked, and takes the focus and the middle of
 * the list once, when it first stands.
 */
export function NotificationMessageRows({ messages, settleAll, whole = false, shown }: { readonly messages: readonly NotificationMessage[]; readonly settleAll?: NotificationsPress; readonly whole?: boolean; readonly shown?: string }) {
  const shownRow = useRef<HTMLButtonElement>(null);
  const led = useRef<string | undefined>(undefined);
  const stands = shown !== undefined && messages.some((message) => message.key === shown);
  useEffect(() => {
    if (!stands || led.current === shown) return;
    led.current = shown;
    shownRow.current?.focus({ preventScroll: true });
    shownRow.current?.scrollIntoView?.({ block: "center" });
  }, [stands, shown]);
  const press = settleAll ? <ConsoleNotificationsSettleAll settleAll={settleAll} /> : null;
  return (
    <>
      {press && !messages[0]?.group ? (
        <div className="flex items-center justify-end" {...slotAttributes(notificationsGroupStyle, { pressed: true })}>
          {press}
        </div>
      ) : null}
      {messages.map((message, index) => {
        const unread = Boolean(message.unread);
        const heading = message.group && message.group !== messages[index - 1]?.group ? message.group : undefined;
        const withPress = Boolean(press && heading && index === 0);
        return (
          <div key={message.key} className="flex min-w-0 flex-col">
            {heading ? (
              <div className="flex items-center justify-between" {...slotAttributes(notificationsGroupStyle, { pressed: withPress })}>
                <span>{heading}</span>
                {withPress ? press : null}
              </div>
            ) : null}
            <div className="flex min-w-0 items-center" {...slotAttributes(notificationsMessageStyle, { unread, shown: message.key === shown })}>
              <button ref={message.key === shown ? shownRow : undefined} type="button" className="flex min-w-0 flex-1 items-center" onClick={message.onOpen} {...slotAttributes(notificationsMessageBodyStyle, {})}>
                {/* The unread dot sits on the kind's mark, so the time keeps the middle of the row. */}
                <span aria-hidden className="relative flex shrink-0 items-center justify-center" {...slotAttributes(notificationsKindStyle, { tone: message.tone ?? "neutral" })}>
                  {message.icon ?? null}
                  <span className="absolute" {...slotAttributes(notificationsUnreadStyle, { unread })} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span {...slotAttributes(notificationsTitleStyle, { unread, whole })}>{message.title}</span>
                  {message.body ? <span {...slotAttributes(notificationsBodyStyle, { whole })}>{message.body}</span> : null}
                </span>
                {message.at ? <span className="shrink-0" {...slotAttributes(notificationsSideStyle, {})}>{message.at}</span> : null}
              </button>
              {message.remove ? (
                <span className="shrink-0" {...slotAttributes(notificationsRemoveStyle, {})}>
                  <Button type="button" size="icon-xs" variant="ghost" aria-label={message.remove.label} title={message.remove.label} onClick={message.remove.onClick}>
                    <Trash2Icon aria-hidden className="size-3.5" />
                  </Button>
                </span>
              ) : null}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** One tab of the strip: its mark, its name and its count. */
function NotificationsTabButton({ tab, chosen, label, count, icon, onChoose }: { readonly tab: NotificationsTab; readonly chosen: boolean; readonly label: string; readonly count?: number; readonly icon: ReactNode; readonly onChoose: (tab: NotificationsTab) => void }) {
  return (
    <button type="button" role="tab" aria-selected={chosen} tabIndex={chosen ? 0 : -1} className="flex flex-1 items-center justify-center" onClick={() => onChoose(tab)} {...slotAttributes(notificationsTabStyle, { chosen })}>
      {icon}
      {label}
      {count === undefined ? null : <span {...slotAttributes(notificationsTabCountStyle, { chosen })}>{shownCount(count)}</span>}
    </button>
  );
}

/**
 * What the console's bell opens: everything that waits on the reader in one place. A head names the
 * panel after the bell. With tabs, the messages received and the work that waits stand on a tab
 * each, the messages first: the messages stand under a heading per day, the first heading carrying
 * the press that settles them, and a press at the foot opens them all;
 * the waiting work is a row per destination with its count, leading there. Without tabs the waiting
 * work stands over the messages in one list, and the settling press in the head.
 */
export function ConsoleNotificationsList({ title, empty, waiting, waitingUnread, messages = [], messagesUnread, settleAll, tabs, openOn, unread = 0, showAll }: ConsoleNotificationsListProps) {
  const areas = waitingAreas(waiting);
  // Until the reader picks a tab, the list opens on the messages, or on the waiting work (what was not
  // read of it included) while no message stands; read on every draw, so messages that arrive after the panel opened lead.
  // Messages that are counted and were not read lead too: they are there, and the tab says why they are not.
  const countedUnread = messagesUnread !== undefined && unread !== null && unread > 0;
  const [picked, setTab] = useState<NotificationsTab | null>(null);
  const tab: NotificationsTab = picked ?? openOn ?? (messages.length === 0 && !countedUnread && (areas.length > 0 || waitingUnread) ? "waiting" : "messages");
  const titled = Boolean(title);
  const headPress = tabs || (messages.length === 0 && messagesUnread) ? undefined : settleAll;
  const head =
    title || headPress ? (
      // Without a name (a sheet that names itself) the head is the settling press alone, at the list's end.
      <div className="flex items-center justify-between" {...slotAttributes(notificationsHeadStyle, { titled })}>
        {title ? (
          <span className="flex items-center" {...slotAttributes(notificationsHeadTitleStyle, {})}>
            <BellIcon aria-hidden />
            {title}
          </span>
        ) : (
          <span />
        )}
        {headPress ? <ConsoleNotificationsSettleAll settleAll={headPress} /> : null}
      </div>
    ) : null;

  if (tabs) {
    const waitingTotal = areas.reduce((sum, area) => sum + area.rows.reduce((inArea, row) => inArea + row.count, 0), 0);
    return (
      <div className="flex flex-col">
        {head}
        <div role="tablist" aria-label={tabs.label} className="flex" {...slotAttributes(notificationsTabsStyle, {})}>
          <NotificationsTabButton tab="messages" chosen={tab === "messages"} label={tabs.messages} count={unread ?? undefined} icon={<InboxIcon aria-hidden />} onChoose={setTab} />
          <NotificationsTabButton tab="waiting" chosen={tab === "waiting"} label={tabs.waiting} count={waitingUnread || waiting === null ? undefined : waitingTotal} icon={<ClipboardListIcon aria-hidden />} onChoose={setTab} />
        </div>
        <div role="tabpanel" aria-label={tab === "messages" ? tabs.messages : tabs.waiting} className="flex flex-col">
          {tab === "messages" ? (
            <>
              {messages.length > 0 || messagesUnread ? (
                <div className="flex flex-col overflow-y-auto" {...slotAttributes(notificationsListStyle, {})}>
                  {messagesUnread ? <NotificationsUnreadLine unread={messagesUnread} /> : null}
                  {/* Nothing is settled over messages that were not read: the reader would settle what they never saw. */}
                  {messages.length > 0 ? <NotificationMessageRows messages={messages} settleAll={settleAll} /> : null}
                </div>
              ) : (
                <NotificationsEmpty text={tabs.messagesEmpty} />
              )}
              {showAll ? (
                <div {...slotAttributes(notificationsFootStyle, {})}>
                  <Button type="button" size="sm" variant="ghost" className="w-full" onClick={showAll.onClick}>
                    {showAll.label}
                    <ChevronRightIcon aria-hidden className="size-4" />
                  </Button>
                </div>
              ) : null}
            </>
          ) : areas.length > 0 || waitingUnread ? (
            <div className="flex flex-col overflow-y-auto" {...slotAttributes(notificationsListStyle, {})}>
              {waitingUnread ? <NotificationsUnreadLine unread={waitingUnread} /> : null}
              <WaitingRows areas={areas} />
            </div>
          ) : (
            <NotificationsEmpty text={tabs.waitingEmpty} />
          )}
        </div>
      </div>
    );
  }

  if (areas.length === 0 && messages.length === 0 && !waitingUnread && !messagesUnread)
    return (
      <div className="flex flex-col">
        {head}
        <NotificationsEmpty text={empty} />
      </div>
    );
  return (
    <div className="flex flex-col">
      {head}
      <div className="flex flex-col overflow-y-auto" {...slotAttributes(notificationsListStyle, {})}>
        {waitingUnread ? <NotificationsUnreadLine unread={waitingUnread} /> : null}
        <WaitingRows areas={areas} />
        {areas.length > 0 && (messages.length > 0 || messagesUnread) ? <div aria-hidden {...slotAttributes(notificationsRuleStyle, {})} /> : null}
        {messagesUnread ? <NotificationsUnreadLine unread={messagesUnread} /> : null}
        <NotificationMessageRows messages={messages} />
      </div>
    </div>
  );
}
