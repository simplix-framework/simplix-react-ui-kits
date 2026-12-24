import { Button } from "@simplix-react/ui";
import { useTranslation } from "@simplix-react/i18n/react";

import { PACKAGE_NAMESPACE } from "./locales";

/** The id of the region a screen is drawn in, which {@link SkipToContent} goes to. */
export const CONSOLE_CONTENT_ID = "console-content";

/**
 * The way past the chrome for a reader who works by the keyboard: the first Tab of a page shows it,
 * and pressing it puts the focus at the head of the screen, so the bar and the menu are not walked
 * through again at every screen. Out of sight and out of the way of a pointer until it has the focus.
 */
export function SkipToContent() {
  const { t } = useTranslation(`${PACKAGE_NAMESPACE}/chrome`);
  const skip = () => {
    const content = document.getElementById(CONSOLE_CONTENT_ID);
    if (!content) return;
    // The region takes the focus for this once: standing focusable, it would take the focus of
    // every press on its ground as well.
    content.tabIndex = -1;
    content.addEventListener("blur", () => content.removeAttribute("tabindex"), { once: true });
    content.focus();
  };
  return (
    <div className="pointer-events-none fixed left-2 top-2 z-50 -translate-y-20 focus-within:pointer-events-auto focus-within:translate-y-0">
      <Button type="button" onClick={skip}>
        {t("skipToContent")}
      </Button>
    </div>
  );
}
