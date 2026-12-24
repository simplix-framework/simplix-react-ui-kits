import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { dismissAllErrors } from "@simplix-react/ui";

/**
 * Empties the error dialog when the reader moves to another route: an error raised by the screen
 * they left would stand over the new one and read as its own, and a few such moves pile them up.
 *
 * <p>The errors go as the move starts, before the new route reads anything, so an error the new
 * screen raises is never dropped with them. A change of the address on one route (a record opened
 * beside its list) keeps them. A console window calls it once; drawn outside a router (a story),
 * it does nothing.
 */
export function useErrorsLeaveWithRoute(): void {
  const router = useRouter({ warn: false }) as ReturnType<typeof useRouter> | undefined;
  useEffect(
    () =>
      router?.subscribe?.("onBeforeLoad", (move) => {
        if (move.pathChanged && move.fromLocation !== undefined) dismissAllErrors();
      }),
    [router],
  );
}
