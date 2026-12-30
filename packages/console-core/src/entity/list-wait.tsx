import { useEffect, useRef, useState } from "react";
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

/** What a list says of its question beside its filters. */
export interface ReadersQuestion {
  /**
   * What the reader asked, as text, for a list whose filters move by themselves, as a cutoff does that follows the clock:
   * the answer is read out when this changes. Left out, the search, the filters, the sort and the page are compared.
   */
  readonly readersQuestion?: string;
}

/** What {@link ListStatus} reads of a list. */
export type ListStatusSource = ListWaitSource & Pick<UseCrudListResult<unknown>, "filters" | "sort"> & ReadersQuestion;

const NOTHING_SAID = { question: "", words: "" };

/** How long after the answer its number is said, so a reader who types on hears that of the last word alone. */
export const ANSWER_PAUSE_MS = 500;

/**
 * What a list says of the answer to a changed search, filter, sort or page: how many rows there are, and which page of how
 * many is drawn. Nothing of the first draw, which its heading says, and nothing of the same question read again.
 */
function useAnswerWords(list: ListStatusSource): string {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const { filters, sort, pagination } = list;
  const { page, pageSize, totalPages } = pagination;
  const question = list.readersQuestion ?? JSON.stringify([filters.search, filters.committedValues, sort.field, sort.direction, page, pageSize]);
  const total = list.isReadingAnew || list.error ? undefined : listTotal(list);
  const words = total === undefined ? "" : total === 0 ? t("recordList.answeredNone") : totalPages > 1 ? t("recordList.answeredPage", { count: total, page, pages: totalPages }) : t("recordList.answered", { count: total });
  const heard = useRef<string | undefined>(undefined);
  const [said, setSaid] = useState(NOTHING_SAID);
  // Taken back once they are no longer true: rows that come and go by themselves would say them again.
  if (said !== NOTHING_SAID && (said.question !== question || said.words !== words)) setSaid(NOTHING_SAID);
  useEffect(() => {
    if (words === "" || heard.current === question) return;
    if (heard.current === undefined) {
      heard.current = question;
      return;
    }
    const pause = setTimeout(() => {
      heard.current = question;
      setSaid({ question, words });
    }, ANSWER_PAUSE_MS);
    return () => clearTimeout(pause);
  }, [question, words]);
  return said.words;
}

/**
 * The line a screen reader hears of a list, one for each: that a changed question is being read, once per wait, and then
 * how many rows answered it. It stands outside the table: what a busy region says is held back until it is no longer busy.
 */
export function ListStatus({ list, reading }: { readonly list: ListStatusSource; readonly reading: boolean }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const answer = useAnswerWords(list);
  return (
    <span role="status" className="sr-only">
      {reading ? t("recordList.readingAnew") : answer}
    </span>
  );
}
