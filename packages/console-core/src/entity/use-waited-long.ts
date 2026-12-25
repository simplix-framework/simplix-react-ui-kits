import { useEffect, useState } from "react";

/** How long an answer may take before a screen says that it is waited for. Under this nobody reads it as a wait. */
export const NOTICED_WAIT_MS = 300;

/**
 * Whether a wait has lasted long enough to be told.
 *
 * <p>The clock starts when the wait does and is not started over by what happens during it: a reader who
 * presses three chips while the first is still being read waits once. The end of the wait answers
 * `false` in the same drawing, so the answer is never drawn as something waited for.
 *
 * @param waiting whether something is waited for now
 * @param after how long the wait stands before it is told, in milliseconds
 */
export function useWaitedLong(waiting: boolean, after: number = NOTICED_WAIT_MS): boolean {
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => setLong(true), after);
    return () => {
      clearTimeout(timer);
      setLong(false);
    };
  }, [waiting, after]);
  return waiting && long;
}
