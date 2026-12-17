import { BellIcon, BellOffIcon } from "lucide-react";
import { ChoiceChips, CrudList, Dialog, DialogFooter, DialogHeader, DialogTitle, type ChoiceChipOption } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";
import { SegmentedControl, type SegmentedControlOption } from "@simplix-react/ui/interaction";

import { BoundedDialogContent } from "../layout/bounded-dialog-content";
import { ConsoleNotificationsSettleAll, NotificationMessageRows, type NotificationMessage, type NotificationsPress } from "./notifications-list";
import {
  notificationsDialogControlsStyle,
  notificationsDialogFiltersStyle,
  notificationsDialogFootStyle,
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
  /** What the dialog says when no message matches. */
  readonly empty: string;
  /** A line at the foot (「받은 알림은 90일 동안 보관합니다」). */
  readonly note?: string;
  /** The page in force, counted from 1, and how to move between pages. */
  readonly pagination: {
    readonly page: number;
    readonly pageSize: number;
    readonly total: number | null | undefined;
    readonly totalPages: number;
    readonly onPageChange: (page: number) => void;
  };
}

/**
 * Every message received, in a dialog over the screen the reader is on. Over the list it offers to
 * show every message or the unread ones alone, how far back to go, which kind, and the press that
 * settles every message; the list stands under a heading per day, each message with its own
 * removing press, and the foot says how long messages are kept beside the pages.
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
  empty,
  note,
  pagination,
}: ConsoleNotificationsDialogProps<R, P, K>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <BoundedDialogContent width="lg">
        <DialogHeader>
          <DialogTitle>
            {/* The title keeps its own slot, so the bell and the name are laid out inside it. */}
            <span className="flex items-center" {...slotAttributes(notificationsDialogTitleStyle, {})}>
              <BellIcon aria-hidden />
              {title}
            </span>
          </DialogTitle>
          <div className="flex flex-col" {...slotAttributes(notificationsDialogFiltersStyle, {})}>
            <div className="flex flex-wrap items-center" {...slotAttributes(notificationsDialogControlsStyle, {})}>
              <SegmentedControl label={read.label} options={read.options} value={read.value} onChange={read.onChange} />
              <SegmentedControl label={period.label} options={period.options} value={period.value} onChange={period.onChange} />
              <span className="flex-1" />
              {settleAll ? <ConsoleNotificationsSettleAll settleAll={settleAll} /> : null}
            </div>
            {kinds ? <ChoiceChips label={kinds.label} options={kinds.options} value={kinds.value} onChange={kinds.onChange} /> : null}
          </div>
        </DialogHeader>
        {messages.length > 0 ? (
          <div className="flex min-w-0 flex-col" {...slotAttributes(notificationsDialogListStyle, {})}>
            <NotificationMessageRows messages={messages} />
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
            <CrudList.Pagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              total={pagination.total}
              totalPages={pagination.totalPages}
              onPageChange={pagination.onPageChange}
            />
          </div>
        </DialogFooter>
      </BoundedDialogContent>
    </Dialog>
  );
}
