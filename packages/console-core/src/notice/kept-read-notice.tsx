import { useLayoutEffect, useRef, useState } from "react";
import { isSameZoneDay, zoneClockOf, zoneDateTimeText } from "@simplix-react/headless";
import { useTranslation } from "@simplix-react/i18n/react";
import { AlertBanner, Button } from "@simplix-react/ui";
import { partAttributes } from "@simplix-react/ui/design";

import { useScreenTimeZone } from "../datetime/screen-time-zone";
import { PACKAGE_NAMESPACE } from "../layout/locales";
import { keptReadStyle } from "./kept-read-notice.style";

/** An earlier answer that a screen still draws, since the read after it failed. */
export interface KeptRead {
  /** When the answer was read, in milliseconds. Left out, the line says only that it is an earlier one. */
  readonly at?: number;
  /** Whether the read answered that the record is gone, or out of the reader's range by now: the line says that then. */
  readonly ended?: boolean;
  /** Reads again, usually the query's `refetch`. The button waits for what it answers. */
  readonly retry?: () => unknown;
}

/** What {@link keptReadOf} reads of a query. */
export interface KeptReadSource {
  readonly data?: unknown;
  readonly isError?: boolean;
  readonly dataUpdatedAt?: number;
  readonly refetch?: () => unknown;
}

/**
 * What a screen drawn from several queries keeps: `undefined` while each one's last read answered. A
 * query that failed with no answer to keep is not counted, since the screen draws that failure itself.
 *
 * <p>Of several, the moment is that of the oldest, which everything drawn is at least as young as, and
 * the retry reads the failed ones alone.
 *
 * <p>React Query calls a read failed only once its own retries are over, and keeps calling it so while
 * it is asked again. So the line does not appear for a read that answers at its second attempt, and
 * does not come and go with each attempt after it was given up.
 *
 * @param reads the queries the screen is drawn from
 */
export function keptReadOf(...reads: readonly (KeptReadSource | undefined)[]): KeptRead | undefined {
  const kept = reads.filter((read): read is KeptReadSource => read?.isError === true && read.data !== undefined);
  if (kept.length === 0) return undefined;
  const moments = kept.map((read) => read.dataUpdatedAt).filter((at): at is number => at !== undefined && at > 0);
  return {
    at: moments.length === kept.length ? Math.min(...moments) : undefined,
    retry: () => Promise.all(kept.map((read) => read.refetch?.())),
  };
}

/** Props for {@link KeptReadNotice}. */
export interface KeptReadNoticeProps {
  /** What is kept, or `undefined` while the last read answered: nothing is drawn then. */
  readonly read: KeptRead | undefined;
  /**
   * Where the line stands: `between` parts that keep their own distance (the default), `over` a block that
   * begins right under it, or inside the `card` of the rows, against its edges, where it takes the inset
   * the card's toolbar has.
   */
  readonly place?: "between" | "over" | "card";
}

/**
 * The line over rows, a record or figures that could not be read again: that they were not refreshed,
 * when they were read, and the way to ask again. They stay in use under it, and it goes by itself
 * once a read answers, the one a returning network causes included.
 *
 * <p><b>Mount it always, and give it `undefined` while nothing failed.</b> What a screen reader is told
 * stands in a region of its own that is there before it speaks: it reads the sentence out once, and
 * neither a retry that fails again nor the button's waiting says it anew.
 */
export function KeptReadNotice({ read, place = "between" }: KeptReadNoticeProps) {
  const { t, locale } = useTranslation(PACKAGE_NAMESPACE + "/notice");
  const zone = useScreenTimeZone();
  const spoken = useRef<HTMLSpanElement>(null);
  const pressed = useRef(false);
  const [asking, setAsking] = useState(false);
  const [answered, setAnswered] = useState(false);
  const kept = read !== undefined;

  // The button goes with the line. Whoever pressed it would be left at the top of the page, and told nothing.
  useLayoutEffect(() => {
    if (kept || !pressed.current) return;
    pressed.current = false;
    if (document.activeElement !== null && document.activeElement !== document.body) return;
    setAnswered(true);
    spoken.current?.focus({ preventScroll: true });
  }, [kept]);

  const at = read?.at === undefined ? undefined : new Date(read.at);
  const time = at && (isSameZoneDay(zone, at, new Date()) ? zoneClockOf(zone, at) : zoneDateTimeText(zone, at, locale));
  const sentence = !read ? "" : time ? t(read.ended ? "kept.endedReadAt" : "kept.readAt", { time }) : t(read.ended ? "kept.endedReadEarlier" : "kept.readEarlier");
  const retry = read?.retry;

  return (
    <>
      <span ref={spoken} role="status" tabIndex={-1} className="sr-only" onBlur={() => setAnswered(false)}>
        {read ? sentence : answered ? t("kept.refreshed") : ""}
      </span>
      {read ? (
        <div {...partAttributes(keptReadStyle, { place })}>
          <AlertBanner
            // The region beside it speaks: as an alert the line would be read out again whenever its button changes.
            role={undefined}
            tone="warning"
            density="sm"
            title={<span aria-hidden="true">{sentence}</span>}
            trailing={
              retry ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={asking}
                  onClick={() => {
                    pressed.current = true;
                    setAsking(true);
                    void Promise.resolve(retry())
                      .catch(() => undefined)
                      .finally(() => setAsking(false));
                  }}
                >
                  {t("kept.retry")}
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : null}
    </>
  );
}
