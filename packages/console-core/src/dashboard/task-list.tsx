import { ChevronRightIcon } from "lucide-react";
import { Button, StatusBadge, type StatusTone } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { scheduleGoStyle, scheduleRowStyle, taskActionRowStyle, taskBadgesStyle, taskDueStyle, taskEmptyStyle, taskSideStyle, taskSubStyle, taskTitleStyle } from "./dashboard.style";

/** One thing to handle, as a dashboard card lists it. */
export interface TaskEntry {
  readonly key: string;
  readonly title: string;
  /** Who or what it concerns, under the title. */
  readonly sub?: string;
  /** When it is due, as the workplace prints it. */
  readonly due?: string;
  /** Where it stands, such as the time left. */
  readonly badge?: { readonly label: string; readonly tone?: StatusTone };
  /** What marks the item beyond where it stands, under its title: each reason it waits. */
  readonly badges?: readonly { readonly label: string; readonly tone?: StatusTone }[];
  /** Opens the item. */
  readonly onClick: () => void;
  /**
   * The one thing done to the item from the list itself, as a button beside its row (「도착 확정」).
   * `disabled` is the reason it cannot be done now, told on the button.
   */
  readonly action?: { readonly label: string; readonly onClick: () => void; readonly disabled?: string };
}

/** Props for {@link DashboardTaskList}. */
export interface DashboardTaskListProps {
  readonly entries: readonly TaskEntry[];
  /** The line shown when there is nothing to handle. */
  readonly emptyLabel: string;
}

/**
 * The rows of a dashboard card: title and context at the left, the badge and due time at the
 * right, each row opening its item. A row may carry the one action taken on its item from the
 * list, as a button beside it. Rows share the schedule's height and hover so the cards of one
 * dashboard read as one surface.
 */
export function DashboardTaskList({ entries, emptyLabel }: DashboardTaskListProps) {
  if (entries.length === 0) return <p {...slotAttributes(taskEmptyStyle, {})}>{emptyLabel}</p>;
  return (
    <div className="flex flex-col">
      {entries.map((entry) => {
        const row = (
          <button
            key={entry.key}
            type="button"
            onClick={entry.onClick}
            className="group grid h-auto min-h-11 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_16px] items-center"
            {...slotAttributes(scheduleRowStyle, { dense: true })}
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate" {...slotAttributes(taskTitleStyle, {})}>
                {entry.title}
              </span>
              {entry.sub ? (
                // One line where cards stand side by side in rows of one height; on a narrower page the line wraps, so its
                // last words (a time, a count) are read.
                <span className="lg:truncate" {...slotAttributes(taskSubStyle, {})}>
                  {entry.sub}
                </span>
              ) : null}
              {entry.badges && entry.badges.length > 0 ? (
                <span className="flex flex-wrap" {...slotAttributes(taskBadgesStyle, {})}>
                  {entry.badges.map((one) => (
                    <StatusBadge key={one.label} tone={one.tone ?? "neutral"} label={one.label} />
                  ))}
                </span>
              ) : null}
            </span>
            <span className="flex flex-col items-end" {...slotAttributes(taskSideStyle, {})}>
              {entry.badge ? <StatusBadge tone={entry.badge.tone ?? "neutral"} label={entry.badge.label} appearance="filled" /> : null}
              {entry.due ? <span {...slotAttributes(taskDueStyle, {})}>{entry.due}</span> : null}
            </span>
            <ChevronRightIcon aria-hidden className="size-3.5" {...slotAttributes(scheduleGoStyle, {})} />
          </button>
        );
        // A row with its own action is two controls side by side: a button cannot hold another.
        return entry.action ? (
          <div key={entry.key} className="flex items-center" {...slotAttributes(taskActionRowStyle, {})}>
            {row}
            <Button type="button" size="sm" disabled={Boolean(entry.action.disabled)} disabledReason={entry.action.disabled} onClick={entry.action.onClick}>
              {entry.action.label}
            </Button>
          </div>
        ) : (
          row
        );
      })}
    </div>
  );
}
