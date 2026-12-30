import { useTranslation } from "@simplix-react/i18n/react";
import type { UseCrudListResult } from "@simplix-react/ui";

import type { KeptRead } from "../notice/kept-read-notice";
import { listTotal, type ListTotalSource } from "./list-total";
import { PACKAGE_NAMESPACE } from "./locales";
import { useWaitedLong } from "./use-waited-long";

/** What a list draws of a changed question that has not been answered. */
export interface ListWait {
  /** Whether the rows still answer the question before, for long enough to be told: `busy` of the table. */
  readonly reading: boolean;
  /** The list's total; `undefined` while it is not known, that of the question before included. */
  readonly total: number | undefined;
  /** The pages the pager offers: none beyond the one asked for while the total is not known. */
  readonly totalPages: number;
}

/** What {@link useListWait} reads of a list; a list hook that does not say what its rows answer is never waited for. */
export type ListWaitSource = ListTotalSource & Pick<UseCrudListResult<unknown>, "isReadingAnew" | "isCountingAnew">;

/**
 * What a list draws while a changed search, filter, sort or page is read. The rows it had stay until
 * the server answers, and a wait long enough to be noticed is told, since a pressed chip otherwise
 * stands over rows it did not narrow, beside a total that is not theirs.
 *
 * <p>A turned page and a changed sort leave the total as it is, so it stands, and with it the way to
 * the page after; anything else counts other rows.
 */
export function useListWait(list: ListWaitSource): ListWait {
  const reading = useWaitedLong(list.isReadingAnew === true);
  const counting = reading && list.isCountingAnew !== false;
  return {
    reading,
    total: counting ? undefined : listTotal(list),
    totalPages: counting ? list.pagination.page : list.pagination.totalPages,
  };
}

/** What {@link keptRowsOf} reads of a list. */
export type KeptRowsSource = Pick<UseCrudListResult<unknown>, "error" | "data" | "answeredAt" | "retry">;

/**
 * The rows a list still draws after a read of them failed, for the line that says so
 * (`KeptReadNotice`); `undefined` while its last read answered. A list with no row to keep says the
 * failure in the table's place.
 */
export function keptRowsOf(list: KeptRowsSource): KeptRead | undefined {
  return list.error !== null && list.data.length > 0 ? { at: list.answeredAt, retry: list.retry } : undefined;
}

/**
 * The line a screen reader hears while a changed list is read, once per wait. It stands outside the
 * table: what a busy region says is held back until it is no longer busy.
 */
export function ListWaitStatus({ reading }: { readonly reading: boolean }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  return (
    <span role="status" className="sr-only">
      {reading ? t("recordList.readingAnew") : ""}
    </span>
  );
}
