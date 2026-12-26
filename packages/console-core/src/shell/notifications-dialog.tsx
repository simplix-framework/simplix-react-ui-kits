import { BellIcon, BellOffIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button, ChoiceChips, Dialog, DialogFooter, DialogHeader, DialogTitle, type ChoiceChipOption } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";
import { SegmentedControl, type SegmentedControlOption } from "@simplix-react/ui/interaction";

import { BoundedDialogContent } from "../layout/bounded-dialog-content";
import { NotificationMessageRows, NotificationsUnreadLine, type NotificationMessage, type NotificationsPress, type NotificationsUnread } from "./notifications-list";
import {
  notificationsDialogChipsStyle,
  notificationsDialogChoiceStyle,
  notificationsDialogControlsStyle,
  notificationsDialogFiltersStyle,
  notificationsDialogFootStyle,
  notificationsDialogPagerStyle,
  notificationsDialogListStyle,
  notificationsDialogNoteStyle,
  notificationsDialogTitleStyle,
  notificationsEmptyStyle,
} from "./notifications-list.style";

/** One choice of the dialog's filters: what it chooses, its options and the one in force. */
export interface NotificationsChoice<K extends string> {
  /** What the choice chooses, for a screen reader (「읽음 상태」). */
  readonly label: string;
  readonly options: readonly SegmentedControlOption<K>[];
  readonly value: K;
  readonly onChange: (key: K) => void;
}

/** Props for {@link ConsoleNotificationsDialog}. */
export interface ConsoleNotificationsDialogProps<R extends string, P extends string, K extends string> {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The dialog's name (「받은 알림」), drawn after the bell. */
  readonly title: string;
  /** Every message or the unread ones alone. */
  readonly read: NotificationsChoice<R>;
  /** How far back the messages go. */
  readonly period: NotificationsChoice<P>;
  /** The kinds of message, one chip each, exactly one lit. */
  readonly kinds?: {
    readonly label: string;
    readonly options: ChoiceChipOption<K>[];
    readonly value: K;
    readonly onChange: (key: K) => void;
  };
  /** The press that settles every message at once; absent where none is unread. */
  readonly settleAll?: NotificationsPress;
  /** The messages of the page in force, newest first. */
  readonly messages: readonly NotificationMessage[];
  /** The key of the message the dialog was opened for: it is marked, and takes the focus and the middle of the list. */
  readonly shown?: string;
  /**
   * Set while the page was not read, or not again: said over the messages that stand, in the place of
   * `empty` where there are none. The foot then writes no range and moves between no pages until
   * messages stand, since neither is known.
   */
  readonly messagesUnread?: NotificationsUnread;
  /** What the dialog says when no message matches. */
  readonly empty: string;
  /** A line at the foot (「받은 알림은 90일 동안 보관합니다」). */
  readonly note?: string;
  /** The page in force, counted from 1, and how to move between pages. */
  readonly pagination: {
    readonly page: number;
    readonly totalPages: number;
    /** The messages the page holds of all, in the caller's words (「1–20 / 24건」). */
    readonly range: string;
    /** The names of the presses to the page before and after, for a screen reader. */
    readonly previous: string;
    readonly next: string;
    readonly onPageChange: (page: number) => void;
  };
}

/**
 * Every message received, in a dialog over the screen the reader is on. Over the list it offers to
 * show every message or the unread ones alone and, at the line's end, how far back to go, then a
 * chip per kind; the list stands under a heading per day, the first carrying the press that settles
 * every message, each message with its own removing press, and the foot says how long messages are
 * kept, how many the page holds and moves between pages. On a phone each choice spans the dialog in
 * equal parts and the chips stay on one line that scrolls sideways.
 */
export function ConsoleNotificationsDialog<R extends string, P extends string, K extends string>({
  open,
  onOpenChange,
  title,
  read,
  period,
  kinds,
  settleAll,
  messages,
  shown,
  messagesUnread,
  empty,
  note,
  pagination,
}: ConsoleNotificationsDialogProps<R, P, K>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <BoundedDialogContent
        width="lg"
        onOpenAutoFocus={(event) => {
          if (shown === undefined) return;
          // The message takes the focus, which waits on the dialog itself while the page is read.
          event.preventDefault();
          const content = event.currentTarget as HTMLElement;
          if (!content.contains(document.activeElement)) content.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {/* The title keeps its own slot, so the bell and the name are laid out inside it. */}
            <span className="flex items-center" {...slotAttributes(notificationsDialogTitleStyle, {})}>
              <BellIcon aria-hidden />
              {title}
            </span>
          </DialogTitle>
          <div className="flex flex-col" {...slotAttributes(notificationsDialogFiltersStyle, {})}>
            <div className="flex flex-wrap items-center justify-between" {...slotAttributes(notificationsDialogControlsStyle, {})}>
              <span className="flex items-center" {...slotAttributes(notificationsDialogChoiceStyle, {})}>
                <SegmentedControl label={read.label} options={read.options} value={read.value} onChange={read.onChange} />
              </span>
              <span className="flex items-center" {...slotAttributes(notificationsDialogChoiceStyle, {})}>
                <SegmentedControl label={period.label} options={period.options} value={period.value} onChange={period.onChange} />
              </span>
            </div>
            {kinds ? (
              <div {...slotAttributes(notificationsDialogChipsStyle, {})}>
                <ChoiceChips label={kinds.label} options={kinds.options} value={kinds.value} onChange={kinds.onChange} />
              </div>
            ) : null}
          </div>
        </DialogHeader>
        {messages.length > 0 || messagesUnread ? (
          <div className="flex min-w-0 flex-col" {...slotAttributes(notificationsDialogListStyle, {})}>
            {messagesUnread ? <NotificationsUnreadLine unread={messagesUnread} /> : null}
            {messages.length > 0 ? <NotificationMessageRows messages={messages} settleAll={settleAll} whole shown={shown} /> : null}
          </div>
        ) : (
          <div className="flex flex-col items-center" {...slotAttributes(notificationsEmptyStyle, {})}>
            <BellOffIcon aria-hidden className="size-5" />
            <p>{empty}</p>
          </div>
        )}
        <DialogFooter>
          <div className="flex w-full flex-wrap items-center justify-between" {...slotAttributes(notificationsDialogFootStyle, {})}>
            {note ? <span {...slotAttributes(notificationsDialogNoteStyle, {})}>{note}</span> : <span />}
            {messages.length === 0 && messagesUnread ? null : (
              <span className="flex items-center" {...slotAttributes(notificationsDialogPagerStyle, {})}>
                <span>{pagination.range}</span>
                <Button type="button" size="icon-sm" variant="outline" aria-label={pagination.previous} disabled={pagination.page <= 1} onClick={() => pagination.onPageChange(pagination.page - 1)}>
                  <ChevronLeftIcon aria-hidden />
                </Button>
                <span aria-current="page">
                  {pagination.page} / {Math.max(pagination.totalPages, 1)}
                </span>
                <Button type="button" size="icon-sm" variant="outline" aria-label={pagination.next} disabled={pagination.page >= pagination.totalPages} onClick={() => pagination.onPageChange(pagination.page + 1)}>
                  <ChevronRightIcon aria-hidden />
                </Button>
              </span>
            )}
          </div>
        </DialogFooter>
      </BoundedDialogContent>
    </Dialog>
  );
}
