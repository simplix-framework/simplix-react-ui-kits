import { BellOffIcon, CheckCheckIcon, XIcon } from "lucide-react";
import { Badge, Button } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import {
  notificationsAreaRowStyle,
  notificationsAreaStyle,
  notificationsBodyStyle,
  notificationsEmptyStyle,
  notificationsHeadStyle,
  notificationsHeadTitleStyle,
  notificationsListStyle,
  notificationsMessageBodyStyle,
  notificationsMessageStyle,
  notificationsRemoveStyle,
  notificationsRuleStyle,
  notificationsSubStyle,
  notificationsTitleStyle,
  notificationsUnreadStyle,
} from "./notifications-list.style";

/** One destination of an area, with how many wait there. */
export interface NotificationAreaRow {
  readonly key: string;
  readonly label: string;
  readonly count: number;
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
  /** Whether the reader has not opened it yet. */
  readonly unread?: boolean;
  /** Opens what the message is about. */
  readonly onOpen: () => void;
  /** Removes the message from the list; absent, it cannot be removed. */
  readonly remove?: { readonly label: string; readonly onClick: () => void };
}

/** Props for {@link ConsoleNotificationsList}. */
export interface ConsoleNotificationsListProps {
  /** The panel's name (「알림」), drawn in its head beside the press that settles every message. */
  readonly title?: string;
  /** What the list says when nothing waits and no message stands. */
  readonly empty: string;
  /** The work that waits, by area; a destination nothing waits at is not drawn, nor an area left with none. */
  readonly waiting?: readonly NotificationArea[];
  /** The messages addressed to the reader, newest first. */
  readonly messages?: readonly NotificationMessage[];
  /** The press that settles every message at once (「모두 읽음」); absent where none is unread. */
  readonly settleAll?: { readonly label: string; readonly onClick: () => void };
}

/** The count as the list writes it: capped, so one busy destination does not widen every row. */
function shownCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/** The areas with something waiting, each with only the destinations that hold it. */
export function waitingAreas(waiting: readonly NotificationArea[] | undefined): NotificationArea[] {
  return (waiting ?? []).map((area) => ({ ...area, rows: area.rows.filter((row) => row.count > 0) })).filter((area) => area.rows.length > 0);
}

/**
 * What the console's bell opens: everything that waits on the reader in one place. A head names the
 * panel and offers to settle every message; the work that waits comes first, by the area of the menu
 * it stands in, each destination with its count and a press that leads there; then the messages
 * addressed to the reader, newest first, an unread one marked by a dot and a strong title, its body
 * read over two lines, each opening what it is about. With neither it says so in the caller's words.
 */
export function ConsoleNotificationsList({ title, empty, waiting, messages = [], settleAll }: ConsoleNotificationsListProps) {
  const areas = waitingAreas(waiting);
  const head =
    title || settleAll ? (
      <div className="flex items-center justify-between" {...slotAttributes(notificationsHeadStyle, {})}>
        {title ? <span {...slotAttributes(notificationsHeadTitleStyle, {})}>{title}</span> : <span />}
        {settleAll ? (
          <Button type="button" size="xs" variant="ghost" onClick={settleAll.onClick}>
            <CheckCheckIcon aria-hidden className="size-3.5" />
            {settleAll.label}
          </Button>
        ) : null}
      </div>
    ) : null;
  if (areas.length === 0 && messages.length === 0)
    return (
      <div className="flex flex-col">
        {head}
        <div className="flex flex-col items-center" {...slotAttributes(notificationsEmptyStyle, {})}>
          <BellOffIcon aria-hidden className="size-5" />
          <p>{empty}</p>
        </div>
      </div>
    );
  return (
    <div className="flex flex-col">
      {head}
      <div className="flex flex-col overflow-y-auto" {...slotAttributes(notificationsListStyle, {})}>
        {areas.map((area) => (
          <div key={area.key} role="group" aria-label={area.label} className="flex flex-col">
            <span {...slotAttributes(notificationsAreaStyle, {})}>{area.label}</span>
            {area.rows.map((row) => (
              <button key={row.key} type="button" className="flex w-full items-center justify-between" onClick={row.onOpen} {...slotAttributes(notificationsAreaRowStyle, {})}>
                <span className="min-w-0 truncate">{row.label}</span>
                <Badge variant="destructive">{shownCount(row.count)}</Badge>
              </button>
            ))}
          </div>
        ))}
        {areas.length > 0 && messages.length > 0 ? <div aria-hidden {...slotAttributes(notificationsRuleStyle, {})} /> : null}
        {messages.map((message) => (
          <div key={message.key} className="relative" {...slotAttributes(notificationsMessageStyle, { unread: Boolean(message.unread) })}>
            <button type="button" className="flex w-full items-start" onClick={message.onOpen} {...slotAttributes(notificationsMessageBodyStyle, {})}>
              <span aria-hidden className="shrink-0" {...slotAttributes(notificationsUnreadStyle, { unread: Boolean(message.unread) })} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate" {...slotAttributes(notificationsTitleStyle, { unread: Boolean(message.unread) })}>
                  {message.title}
                </span>
                {message.body ? <span {...slotAttributes(notificationsBodyStyle, {})}>{message.body}</span> : null}
                {message.at ? <span {...slotAttributes(notificationsSubStyle, {})}>{message.at}</span> : null}
              </span>
            </button>
            {message.remove ? (
              <span className="absolute" {...slotAttributes(notificationsRemoveStyle, {})}>
                <Button type="button" size="icon-xs" variant="ghost" aria-label={message.remove.label} title={message.remove.label} onClick={message.remove.onClick}>
                  <XIcon aria-hidden className="size-3.5" />
                </Button>
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
