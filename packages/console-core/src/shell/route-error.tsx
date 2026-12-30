import { useRouterState } from "@tanstack/react-router";

import { ScreenErrorPage, ScreenLoadErrorPage, ServerErrorPage, WindowScreen } from "../error";

/**
 * Whether an error is the browser failing to load a screen's file: a lazily loaded route chunk a
 * deploy replaced, or one a dropped connection cut off. Each browser words it its own way.
 *
 * @param error whatever the route threw
 * @returns true when the screen's file could not be loaded
 */
export function isScreenLoadFailure(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\w-]+ failed|Unable to preload CSS/i.test(
    message,
  );
}

/**
 * Which failure page a thrown error is told by: a server failure (an error carrying a 5xx status,
 * as a route loader's read throws it) is the server's, a screen whose file could not be loaded is
 * told as that, and everything else, a screen that threw while it was being drawn included, is
 * the screen's own.
 *
 * @param error whatever the route threw
 * @returns the page's kind and, for a server failure, the status the page names
 */
export function routeFailureOf(
  error: unknown,
): { readonly kind: "server"; readonly code: string } | { readonly kind: "load" } | { readonly kind: "screen" } {
  const status = typeof error === "object" && error !== null ? (error as { status?: unknown }).status : undefined;
  if (typeof status === "number" && status >= 500 && status <= 599) return { kind: "server", code: String(status) };
  return isScreenLoadFailure(error) ? { kind: "load" } : { kind: "screen" };
}

/**
 * What a route that failed draws in place of its screen, with the console around it: the router's
 * `defaultErrorComponent`. Left to the root route's boundary, one screen that failed took the menu
 * with it, which is the way to every other screen.
 *
 * <p><b>The page says whose failure it was.</b> A render crash is the screen's, and a page that
 * blames the server with a 500 under it sends the reader to a system that answered nothing wrong.
 * A file that could not be loaded is neither (`ScreenLoadErrorPage`).
 */
export function RouteFailure({ error, reset }: { error: Error; reset?: () => void }) {
  console.error(error);
  const failure = routeFailureOf(error);
  if (failure.kind === "server") return <ServerErrorPage reset={reset} code={failure.code} />;
  return failure.kind === "load" ? <ScreenLoadErrorPage /> : <ScreenErrorPage reset={reset} />;
}

/**
 * What a route draws while its screen's file has not come: the router's `defaultPendingComponent`, where
 * `defaultPendingMs` is how long the application waits for the answer of a read. An `import()` has no limit
 * of its own, so a file that neither came nor failed left the reader on the screen before it for a minute
 * with no word of it. The wait is told as the failure of a screen is, with the way to try again beside it,
 * and the screen opens by itself where its file comes after all.
 *
 * <p>The router draws the same component for a part of an open screen that waits for its own code. That
 * is no screen that did not come, so nothing is said there: such a part states its own waiting.
 */
export function RouteLate() {
  const waits = useRouterState({ select: (state) => state.matches.some((match) => match.status === "pending") });
  return waits ? <ScreenLoadErrorPage late /> : null;
}

/**
 * A root route's error boundary, which replaces the whole layout rather than filling it.
 *
 * <p><b>The screen height is supplied here.</b> A failure page centres inside the height it is
 * given, and a root route is the one mount that gives it none: there is no console around it to
 * fill.
 */
export function RouteErrorFallback({ error, reset }: { error: Error; reset?: () => void }) {
  return (
    <WindowScreen>
      <RouteFailure error={error} reset={reset} />
    </WindowScreen>
  );
}
