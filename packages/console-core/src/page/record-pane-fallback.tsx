import { useContext } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { QueryClientContext } from "@tanstack/react-query";
import { CrudDetail, EmptyState, Heading, QueryFallback, type QueryFallbackProps } from "@simplix-react/ui";

import { PACKAGE_NAMESPACE as LAYOUT_NAMESPACE } from "../layout/locales";
import { RecordPaneContext, useToldInPane, useUnreadRead } from "../layout/record-pane";
import { UnreadableRecord } from "../layout/unreadable-record";

/** The error of a read that answered and brought no record, for {@link UnreadableRecord} to word. */
const NO_RECORD = { status: 404 };

/**
 * What a pane draws while its form has no record to draw: the pane's title and its way out around a
 * spinner, and around the reason once the read came to nothing.
 *
 * <p>Every form returns `QueryFallback` until its record is read. In a dialog or a side pane that is
 * all the pane holds, so a deleted record's edit address used to open a white band with one grey
 * line, no title and nothing to press. {@link CrudPage} gives this to the framework
 * (`QueryFallbackPaneProvider`), so no form states it. The reason is taken from the read itself: a
 * record that is not there, one outside the reader's range, or a read that failed, which alone offers
 * to read again.
 */
export function RecordPaneFallback({ isLoading, isError, onRetry, notFoundMessage }: QueryFallbackProps) {
  const { t } = useTranslation(LAYOUT_NAMESPACE + "/tiles");
  const pane = useContext(RecordPaneContext);
  const unread = useUnreadRead(pane?.recordId);
  useToldInPane(pane?.recordId);
  const error = unread ? unread.error : isError ? undefined : NO_RECORD;
  return (
    <CrudDetail header={pane ? <Heading level={4} as="h2">{pane.title}</Heading> : undefined} onClose={pane?.close} footer={<CrudDetail.DefaultActions onClose={pane?.close} />}>
      {isLoading ? (
        // Inside the frame the framework draws its own spinner.
        <QueryFallback isLoading />
      ) : notFoundMessage && !unread && !isError ? (
        <EmptyState size="sm" title={notFoundMessage} />
      ) : (
        <div role="alert">
          <UnreadableRecord record={t("unreadable.record")} error={error} size="sm" onRetry={onRetry ?? unread?.retry} />
        </div>
      )}
    </CrudDetail>
  );
}

/**
 * What a page draws for an open record or form its screen drew nothing for (a render function that
 * answered `null`): the pane still being read while a read on screen is on its way, and a record that
 * is not there otherwise, never an empty pane.
 */
export function UndrawnPanel() {
  const client = useContext(QueryClientContext);
  const waiting = (client?.isFetching({ type: "active", predicate: (query) => query.state.data === undefined }) ?? 0) > 0;
  return <RecordPaneFallback isLoading={waiting} />;
}
