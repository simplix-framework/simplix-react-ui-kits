import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { AlertBanner, Button, Flex, Stack, Text } from "@simplix-react/ui";

import { PACKAGE_NAMESPACE } from "../layout/locales";
import { DISMISSIBLE_NOTICE_KIND_STYLE, type DismissibleNoticeKind } from "./notice-kind";
import { useRegisterNotice } from "./notice-registry";
import { type ActionOrUnbuilt, UNBUILT, UnbuiltAction } from "./unbuilt-action";
import { useNoticeDismissals } from "./dismissal-source";
import {
  explanationCardStyle,
  noticeActionStyle,
  noticeActionsStyle,
  noticeBodyStyle,
  noticeCardStyle,
  noticeChevronStyle,
  noticeTextStyle,
  noticeTitleStyle,
} from "./notice-card.style";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

/** One of the verbs a card offers under its text. */
export interface NoticeCardAction {
  /** What the button says. */
  readonly label: string;
  /**
   * What pressing it does, or `UNBUILT` where the screen it leads to does not exist yet: the
   * button is then drawn disabled with the not-built mark, never as a control that does nothing.
   */
  readonly onAction: ActionOrUnbuilt;
  /** `primary` is the way out of the state the card is about; the rest are quieter. */
  readonly emphasis?: "primary" | "secondary";
}

/** Props for {@link NoticeCard}. */
export interface NoticeCardProps {
  /**
   * The constant this card is known by, for as long as the card exists.
   *
   * <p>Written here at the definition site and never worked out from where the card sits: a key
   * built from a route or a position moves the moment a screen is rearranged, and every operator
   * who put the card away meets it again with no idea why.
   *
   * <p>Namespaced by the screen that owns it — `site.list.licenceCap`. Starts with a letter or a
   * digit, then letters, digits, dots, hyphens and underscores.
   */
  readonly noticeKey: string;
  /** Which of the three this is. Decides the icon, the tint, and which header control lists it. */
  readonly kind: DismissibleNoticeKind;
  /** What the card is called, on the card and again in the dropdown. */
  readonly title: string;
  /** The line under the title saying what the card settles. */
  readonly hint?: string;
  /** More than the one line, when the card genuinely holds more. */
  readonly children?: ReactNode;
  /**
   * Whatever else sits at the right of the card — a legal-source badge, a destination a later
   * chapter builds.
   *
   * <p>For anything that is not a plain button. A pressable action goes through
   * {@link NoticeCardProps.actionLabel} instead, so the header can draw it too.
   */
  readonly trailing?: ReactNode;
  /** What the card's own button says. Drawn on the card and again in the dropdown. */
  readonly actionLabel?: string;
  /**
   * What that button does — opening the card's explanation, usually.
   *
   * <p>Give it a stable identity ({@link useCallback}), because the header compares it on every
   * render to decide whether its list changed.
   */
  readonly onAction?: () => void;
  /**
   * Whether the card's own button discloses {@link NoticeCardProps.body}, and whether it is open.
   *
   * <p>Left out, the button is a plain action. Set, it carries `aria-expanded` and a chevron that
   * turns as the body opens under the card's title.
   */
  readonly expanded?: boolean;
  /** What the card's button opens inside the card, under its title, when `expanded` is true. */
  readonly body?: ReactNode;
  /**
   * Several verbs, drawn as a row of buttons under the card's text, the primary one first.
   *
   * <p>For a card that offers more than one way forward. The first is the one the header's
   * dropdown offers as well, unless {@link NoticeCardProps.actionLabel} names another.
   */
  readonly actions?: readonly NoticeCardAction[];
  /**
   * Keeps the card on the header's list after it has unmounted, so the control that brings it back
   * outlives its surface. For a card drawn inside a modal (a record's drawer, a dialog), which is
   * unmounted while closed: without it, a card put away there leaves no route back once the surface
   * closes. See {@link NoticeEntry.retain}.
   */
  readonly retain?: boolean;
}

/**
 * A standing explanation or warning on a list or a detail screen, which the reader can put away.
 *
 * <p><b>Why it can be put away at all.</b> The card is true of every row and every day, so it goes
 * on taking the same space after the reader has learned it — and what it pushes below the fold is
 * the rows they came for. Putting it away is remembered for that operator, on the server: a
 * dismissal that died with the page would bring the card back on the next navigation, which is the
 * complaint this exists to answer. The header keeps a control per kind that lists this screen's
 * cards and brings any of them back.
 *
 * <p><b>Every standing message is a card, whatever its kind and whatever its words.</b> 알림 ·
 * 경고 · 도움말 · 위험 alike, and a live count in the title changes nothing: a card saying
 * 「정책이 없는 안전구역이 1개 있습니다」 closes like every other one. Two things make that
 * safe. The dismissal is remembered per operator on the server, so it is this reader's and nobody
 * else's; and the header control for that kind is tinted and pulses while a card of its kind is
 * hidden, so putting one away MOVES it rather than losing it — the reader can see from any route
 * that something of that kind is standing, and bring it back in one press. That is the argument
 * `notice-kind.ts` already makes for `danger`, and it is true of all four kinds.
 *
 * <p><b>What is not a card is a transient failure</b> — the answer to something the reader just
 * did, gone on the next attempt. 「코드가 틀렸습니다」 on a sign-in panel,
 * 「연결하지 못했습니다」 after pressing a test button, a field that refuses the value being
 * typed. Those stay `AlertBanner`, and they still pass `icon` — a message that reaches only the
 * reader who can separate the two tints has reached half of them. The test is whether the message
 * survives the reader doing nothing: if it is still there a minute later, it stands, and it closes.
 */
export function NoticeCard({
  noticeKey,
  kind,
  title,
  hint,
  children,
  trailing,
  actionLabel,
  onAction,
  expanded,
  body,
  actions,
  retain,
}: NoticeCardProps) {
  // The words of the card's own controls are the kit's: a product draws a card on every generated
  // screen and writes none of them.
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/notice");
  const dismissals = useNoticeDismissals();
  const style = DISMISSIBLE_NOTICE_KIND_STYLE[kind];

  const first = actions?.[0];
  useRegisterNotice({
    noticeKey,
    kind,
    title,
    hint,
    actionLabel: actionLabel ?? first?.label,
    onAction: actionLabel ? onAction : typeof first?.onAction === "function" ? first.onAction : undefined,
    retain,
  });

  // **Put away by folding, not by vanishing.** Removed on the frame of the press, every row under
  // the card jumps up by its height. The card first folds its height to nothing (the same fold the
  // figure row uses, so a design times both alike), and only then is it recorded as hidden.
  // `open` draws the fold at full height for one frame so the closing has a start to run from.
  const [leaving, setLeaving] = useState<"no" | "open" | "closing">("no");
  const fold = useRef<HTMLDivElement>(null);
  const hide = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dismissals.hide(noticeKey);
      return;
    }
    setLeaving("open");
  }, [dismissals, noticeKey]);
  useLayoutEffect(() => {
    if (leaving !== "open") return;
    const frame = requestAnimationFrame(() => setLeaving("closing"));
    return () => cancelAnimationFrame(frame);
  }, [leaving]);
  useEffect(() => {
    if (leaving !== "closing") return;
    const element = fold.current;
    const done = () => {
      setLeaving("no");
      dismissals.hide(noticeKey);
    };
    const onEnd = (event: TransitionEvent) => {
      if (event.target === element && event.propertyName === "grid-template-rows") done();
    };
    element?.addEventListener("transitionend", onEnd);
    // A design with no fold duration fires no end event.
    const fallback = window.setTimeout(done, 800);
    return () => {
      window.clearTimeout(fallback);
      element?.removeEventListener("transitionend", onEnd);
    };
  }, [leaving, dismissals, noticeKey]);

  // **A card brought back has to be brought back where the reader is looking.** The control that
  // restores it is in the page header, and the card itself may sit anywhere below — a thousand
  // pixels down inside a tab body, on the screen this was reported from. Pressing 「다시 보이기」
  // then changes nothing the reader can see, and the honest reading of that is that the button is
  // broken. Scrolled to, the press has an answer.
  //
  // Only on the transition from hidden to shown: a card that was on the screen all along is
  // already where the reader put it, and dragging the page to it on every render would fight them.
  const box = useRef<HTMLDivElement>(null);
  const wasHidden = useRef(false);
  const hiddenNow = dismissals.ready && dismissals.isHidden(noticeKey);
  // Read during render, before the effect below records the change: true on the one render where a
  // hidden card comes back, which is when it draws its entrance.
  const arriving = wasHidden.current && !hiddenNow;
  useEffect(() => {
    if (wasHidden.current && !hiddenNow) {
      box.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    wasHidden.current = hiddenNow;
  }, [hiddenNow]);

  // Nothing is drawn until the operator's own set has answered. Drawing first and taking it away
  // a moment later moves every row on the screen down and then back up, and it shows them a card
  // they have already put away — the one outcome this whole mechanism exists to prevent.
  if (!dismissals.ready || dismissals.isHidden(noticeKey)) return null;

  // Whether the card draws its own button beside the close button: the title line takes the
  // height of the taller control.
  const hasAction = Boolean(actionLabel && onAction);
  const card = (
    <div
      ref={box}
      className={arriving ? ARRIVING : undefined}
      {...(kind === "help"
        ? slotAttributes(explanationCardStyle, { kind, action: hasAction })
        : slotAttributes(noticeCardStyle, { kind, action: hasAction }))}
    >
    <AlertBanner
      tone={style.tone}
      icon={style.icon}
      density="sm"
      // `AlertBanner` announces itself as an alert, which is right for a refusal that just
      // arrived and wrong for an explanation that has been on the screen since it loaded — a
      // reader on a screen reader would meet every help card as an interruption. Only the
      // warning kind keeps it.
      role={kind === "warning" ? "alert" : "note"}
      trailing={
        <Flex align="center" gap="xs">
          {trailing}
          {hasAction && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAction}
              aria-expanded={expanded}
              {...partAttributes(noticeActionStyle, { kind })}
            >
              {actionLabel}
              {expanded !== undefined && (
                <ChevronDownIcon aria-hidden {...slotAttributes(noticeChevronStyle, { open: expanded })} />
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={t("notice.hide", { title })}
            title={t("notice.hideShort")}
            onClick={hide}
          >
            <XIcon aria-hidden />
          </Button>
        </Flex>
      }
    >
      <Stack gap="none">
        {/* The title and the line under it; a design may set them side by side on one line. */}
        <div className="flex" {...slotAttributes(noticeTextStyle, { kind })}>
          <Text weight="medium" {...partAttributes(noticeTitleStyle, { action: hasAction })}>
            {title}
          </Text>
          {hint && (
            <Text size="caption" tone="muted">
              {hint}
            </Text>
          )}
        </div>
        {children}
        {actions && actions.length > 0 && (
          <div className="flex flex-wrap items-center" {...slotAttributes(noticeActionsStyle, {})}>
            {actions.map((one) =>
              one.onAction === UNBUILT ? (
                <UnbuiltAction
                  key={one.label}
                  label={one.label}
                  variant={one.emphasis === "primary" ? "default" : "ghost"}
                />
              ) : (
                <Button
                  key={one.label}
                  type="button"
                  variant={one.emphasis === "primary" ? "default" : "ghost"}
                  size="sm"
                  onClick={one.onAction}
                >
                  {one.label}
                </Button>
              ),
            )}
          </div>
        )}
        {/* Mounted closed as well as open, so opening is the rows growing rather than a jump; a
            closed body is out of the reading order and the focus order both. */}
        {body !== undefined && (
          <div
            className="grid"
            aria-hidden={!expanded}
            inert={!expanded}
            {...slotAttributes(noticeBodyStyle, { open: expanded === true })}
          >
            <div className="min-h-0 overflow-hidden">{body}</div>
          </div>
        )}
      </Stack>
    </AlertBanner>
    </div>
  );

  if (leaving === "no") return card;
  return (
    <div ref={fold} className="tiles-fold" data-open={leaving === "open" ? "true" : "false"}>
      <div>{card}</div>
    </div>
  );
}

/** The entrance a card brought back from the header draws. */
const ARRIVING = "animate-in fade-in-0 slide-in-from-top-1";
