import { Link } from "@tanstack/react-router";
import { Home, RefreshCw, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { browserStorage } from "@simplix-react/headless";
import { Button } from "@simplix-react/ui";

import { holdsUnsavedInput } from "../entity/unsaved-input";
import { FailurePage } from "./error-pages";
import { PACKAGE_NAMESPACE } from "./locales";

/** When a page was last loaded anew for a file a screen needs, so that a file nobody serves is not asked for without end. */
const LOADED_AT = "console.screen-loaded-anew";
const LOAD_AGAIN_AFTER_MS = 60_000;
/** How long the address is asked whether it answers before the reader is told that it does not. */
const PROBE_MS = 5_000;

/** What the browser says of its connection, read again as it changes. */
function useOffline(): boolean {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener("online", changed);
      window.addEventListener("offline", changed);
      return () => {
        window.removeEventListener("online", changed);
        window.removeEventListener("offline", changed);
      };
    },
    () => navigator.onLine === false,
    () => false,
  );
}

/**
 * Whether this page's address answers. A page loaded anew where it does not is the browser's own
 * error page, with no menu and no way back.
 */
async function addressAnswers(): Promise<boolean> {
  try {
    return (await fetch(window.location.href, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(PROBE_MS) })).ok;
  } catch {
    return false;
  }
}

/** Takes the one page load a failed file is given by itself, or answers false where it was given one a moment ago. */
function takeOwnLoad(): boolean {
  const storage = browserStorage("session");
  if (Date.now() - Number(storage?.getItem(LOADED_AT) ?? 0) < LOAD_AGAIN_AFTER_MS) return false;
  storage?.setItem(LOADED_AT, String(Date.now()));
  return true;
}

/**
 * Keeps the router from loading the page anew by itself where a screen's file could not be read, and
 * leaves that to {@link ScreenLoadErrorPage}, which asks first whether the address answers.
 *
 * <p>The router takes a file it could not read for one a deploy replaced and reloads the page. Without
 * a connection there is no page to load: the console went away under the reader, and the browser's own
 * error page stood in its place. The build tells of such a file by an event (`vite:preloadError`) and
 * the router knows it by the browser's words, so the words are led by others.
 *
 * @returns stops it
 */
export function holdFailedScreenLoads(): () => void {
  const hold = (event: Event) => {
    const error = (event as Event & { payload?: unknown }).payload;
    if (error instanceof Error) error.message = `A screen's file was not read. ${error.message}`;
  };
  window.addEventListener("vite:preloadError", hold);
  return () => window.removeEventListener("vite:preloadError", hold);
}

/** Props for {@link ScreenLoadErrorPage}. */
export interface ScreenLoadErrorPageProps {
  /**
   * The file was not refused: it has only not come yet. The page is not loaded anew by itself as this appears,
   * since a file still on its way opens the screen on its own, and a load would ask for it from the start.
   */
  readonly late?: boolean;
}

/**
 * A screen whose file could not be loaded: a deploy replaced it, or the connection dropped. The page is
 * loaded anew, which is what fetches the file, only once its address answers: by itself as the page
 * appears (once a minute at most) and as the connection returns, and on the reader's press. While a form
 * on screen holds input nobody saved, nothing but that press loads it.
 */
export function ScreenLoadErrorPage({ late = false }: ScreenLoadErrorPageProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const offline = useOffline();
  // Online, the address is asked before anything is said: after a deploy the page is loaded anew at once.
  const [state, setState] = useState<"asking" | "silent" | "answers">(() => (navigator.onLine === false ? "silent" : late ? "answers" : "asking"));
  const gone = useRef(false);

  const loadAnew = useCallback(async (by: "press" | "connection" | "itself") => {
    setState("asking");
    const answers = await addressAnswers();
    if (gone.current) return;
    if (answers && (by === "press" || (!holdsUnsavedInput() && (by === "connection" || takeOwnLoad())))) window.location.reload();
    else setState(answers ? "answers" : "silent");
  }, []);

  const wasOffline = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (!offline && wasOffline.current) void loadAnew("connection");
    else if (!offline && wasOffline.current === undefined && !late) void loadAnew("itself");
    wasOffline.current = offline;
  }, [offline, late, loadAnew]);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);

  const asking = state === "asking" && !offline;
  const words = offline ? "Offline" : asking ? "Asking" : state === "silent" ? "Silent" : "";
  return (
    <FailurePage
      icon={offline || state === "silent" ? <WifiOff /> : <RefreshCw />}
      tint={asking ? "slate" : "red"}
      title={t(`error.screenLoad${words}Title`)}
      description={t(`error.screenLoad${words}Description`)}
      actions={
        <>
          <Link to="/">
            <Button variant="outline">
              <Home />
              {t("error.goHome")}
            </Button>
          </Link>
          <Button loading={asking} onClick={() => void loadAnew("press")}>
            <RefreshCw />
            {t("error.tryAgain")}
          </Button>
        </>
      }
    />
  );
}
