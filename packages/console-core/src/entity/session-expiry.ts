/**
 * Whether a failure is the session ending rather than a request going wrong.
 *
 * <p>The auth stack raises this when a token can no longer be refreshed, and it raises it as its
 * own error rather than as an HTTP status — so the 401 guards of the query client never see it, it classifies as
 * 「unknown」, and the dialog shows the stack's internal English sentence under a title saying
 * nobody knows what happened. Somebody does: the session expired, `onRefreshFailure` already acted
 * on it, and the sign-in page already says so in the reader's own language.
 *
 * @param error whatever the query or mutation rejected with
 * @returns true when this is an expired session and not a failed request
 */
export function isSessionExpiry(error: unknown): boolean {
  return (
    typeof error === "object"
    && error !== null
    && (error as { code?: unknown }).code === "REFRESH_FAILED"
  );
}
