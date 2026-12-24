import { useTranslation } from "@simplix-react/i18n/react";
import { Button } from "@simplix-react/ui";

import { recordIsAbsent, recordIsOutOfScope } from "../api";
import { KOREAN_PARTICLES, localeParticle } from "../i18n";
import { PACKAGE_NAMESPACE } from "./locales";
import { StatePanel } from "./state-panel";

/** Props for {@link UnreadableRecord}. */
export interface UnreadableRecordProps {
  /**
   * What the record is called on this screen, so the sentence names the thing the reader asked
   * for — 「작업」, 「회차」, 「짝」. In Korean the particle after it is worked out rather
   * than written in.
   */
  readonly record: string;
  /** Whatever the read handed back, which is what decides which of the three answers this is. */
  readonly error: unknown;
  /** Drawn smaller inside a panel beside a list; the default suits a page. */
  readonly size?: "sm" | "md";
  /**
   * Reads again, usually the query's `refetch`. Offered as 「다시 시도」 only for a read that failed:
   * a record that is not there, or one outside the reader's range, answers the same a second time.
   */
  readonly onRetry?: () => void;
}

/**
 * What a screen says when the record its address named did not come back.
 *
 * <p><b>A silent no-op is the defect this replaces.</b> Three screens reached by an `?id=` answered
 * the same refusal three ways: one raised the console's dialog and drew its comparison with both
 * columns empty, two drew a panel each had written for itself. A reader who followed a colleague's
 * link cannot tell a range boundary from a mistyped id from a deleted record, and a screen that
 * answers with the base list has not mentioned the question they asked.
 *
 * <p><b>The three answers are separated because the server separates them.</b> A record outside
 * the reader's range answers 403 and one that is not there answers 404, so 「범위를 요청하세요」 and
 * 「주소를 확인하세요」 go to the reader they are true of. `isError` alone conflates them, and
 * telling somebody with a mistyped identifier to ask for a range is the original confusion told
 * with more confidence.
 *
 * <p><b>The refusal says what happened and never why.</b> The record exists and this account may
 * not read it; naming the workplace or the owner would leak across the boundary the refusal exists
 * to hold. What it offers instead is the two things the reader can act on — pick another from the
 * list, or ask for the range.
 *
 * <p><b>Not the console's error dialog, and not instead of it.</b> The dialog is the answer to the
 * request that failed and it closes; this is the answer to the question the address asked, and it
 * stays until the reader picks something else.
 *
 * <p><b>Only the failure can be asked again.</b> 「잠시 후 다시 시도하세요」 with nothing to press
 * sends the reader to reload the whole page, so a read that failed offers `onRetry` beside the
 * sentence. The other two answers offer nothing: the server has answered, and a second read
 * returns the same refusal.
 *
 * @param props the record's noun on this screen, the error the read handed back and the way to read again
 * @returns the panel
 */
export function UnreadableRecord({ record, error, size = "md", onRetry }: UnreadableRecordProps) {
  const { t, locale } = useTranslation(`${PACKAGE_NAMESPACE}/tiles`);
  const kind = recordIsOutOfScope(error) ? "denied" : recordIsAbsent(error) ? "absent" : "failed";
  // Korean alone writes a particle after the noun; another language takes the noun as it is.
  const object = record + localeParticle(locale, record, KOREAN_PARTICLES.object);
  return (
    <StatePanel
      icon={kind === "denied" ? "lock" : kind === "absent" ? "search-x" : "unplug"}
      size={size}
      title={t(`unreadable.${kind}Title`, { record: object })}
      description={t(`unreadable.${kind}Body`, { record })}
      action={
        kind === "failed" && onRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            {t("unreadable.retry")}
          </Button>
        ) : undefined
      }
    />
  );
}
