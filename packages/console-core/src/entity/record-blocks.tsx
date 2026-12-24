import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { QueryClientContext, type Query } from "@tanstack/react-query";
import { useTranslation } from "@simplix-react/i18n/react";
import { AlertBanner, Button, Flex, Stack, type ActionBarAction, type ActionBarStandard, type StatusTone, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@simplix-react/ui";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { NoticeCard } from "../notice/notice-card";
import { NoticeMenu } from "../notice/notice-menu";
import type { DismissibleNoticeKind } from "../notice/notice-kind";
import { recordIsAbsent, recordIsOutOfScope } from "../api";
import { PACKAGE_NAMESPACE } from "./locales";
import { recordNoteIconStyle, recordNoteStyle, verbBlockedStyle, verbReasonIconStyle, verbReasonStyle } from "./record-blocks.style";

/** A message inside a panel, a form or a dialog: it stays as long as what it explains is on screen. */
export interface RecordNotice {
  readonly key: string;
  readonly tone: "info" | "warning" | "danger" | "success";
  readonly title: string;
  readonly body?: string;
  /** An action the message offers, such as opening the list it is about. */
  readonly action?: { readonly label: string; readonly onClick?: () => void };
  /**
   * The constant the reader's put-away choice is kept under, which makes the notice a standing
   * message: the state it describes holds for as long as the record is in it, whether or not the
   * reader does anything. It is drawn as a notice card with a close, remembered per operator, and
   * listed on the header's control for its tone, so closing it moves the message rather than
   * losing it (frontend invariant #73).
   *
   * <p>Namespaced by the screen that owns it (`speech.userVoice.suspended`) and written at the
   * definition site: the key is per state, not per record, because a key built from a record id
   * is one more entry in the operator's set for every record they ever opened. Absent, the notice
   * is a banner, which is right only for the answer to something the reader just did (a failed
   * read, a refused submit). A `success` tone has no card kind and is always a banner. Inside a
   * dialog a card is not mounted while the dialog is closed, so its owner also declares it with
   * `NoticeDeclaration`.
   */
  readonly noticeKey?: string;
  /**
   * Whether the state the notice is about holds (`when: record?.standing === "SUSPENDED"`). A
   * notice whose `when` is false is not drawn, so a detail declares every notice it can raise in
   * one list; absent, it is drawn.
   */
  readonly when?: boolean;
}

/** The glyph each tone's notice leads with, so the tone is not carried by colour alone. */
const NOTICE_ICON = { info: InfoIcon, warning: TriangleAlertIcon, danger: CircleAlertIcon, success: CircleCheckIcon } as const;

/**
 * The notices whose state holds, in their declared order.
 *
 * @param notices every notice the record can raise
 */
export function raisedRecordNotices(notices: readonly RecordNotice[] | undefined): RecordNotice[] {
  return (notices ?? []).filter((notice) => notice.when !== false);
}

/** The key of the notice a record draws when its read failed, as the generated detail writes it. */
export const READ_FAILED_NOTICE_KEY = "read-failed";

/** A read that failed for a reason a second read can change: not a record that is absent or out of the reader's range. */
function readCanBeRetried(query: Query): boolean {
  return query.state.status === "error" && !recordIsAbsent(query.state.error) && !recordIsOutOfScope(query.state.error);
}

/**
 * The retry a failed-read notice offers when its screen gave it none: every read on screen that
 * failed is read again.
 *
 * <p><b>A failure nobody can act on sends the reader to reload the page.</b> A record says that
 * its read failed in a notice; the way to read again belongs beside that sentence, and the kit
 * gives it so that every record has it, the ones laid down before this existed included. What
 * failed with the record (its list behind it, a count) failed for the same reason more often than
 * not, so one press asks for all of it again.
 *
 * <p><b>Nothing is offered where asking again changes nothing.</b> A record that is not there
 * (404) and one outside the reader's range (403) answer the same a second time, so the retry is
 * drawn only while a read on screen failed another way, and it reads only those again. Outside a
 * query client there is nothing to ask, and the notice only says so.
 */
function useReadRetry(): RecordNotice["action"] {
  const client = useContext(QueryClientContext);
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  // Read as it is drawn: the notice stands only while its record's read is failed, and the screen
  // draws again when that read changes, so the answer is the cache's at that moment.
  const retryable = client ? client.getQueryCache().findAll({ type: "active", predicate: readCanBeRetried }).length > 0 : false;
  return useMemo(
    () =>
      client && retryable
        ? {
            label: t("screen.retry"),
            onClick: () => {
              void client.refetchQueries({ type: "active", predicate: readCanBeRetried });
            },
          }
        : undefined,
    [client, retryable, t],
  );
}

/** A control in a row of verbs: the panel's reading verbs, a tab's own verbs, a dialog's foot. */
export interface RecordVerb {
  readonly label: string;
  readonly onClick?: () => void;
  /** The reason it cannot be pressed; set, it is drawn disabled and shows this reason in a tooltip on a hover, the focus or a press. */
  readonly disabled?: string;
  /** `primary` finishes the work, `danger` cannot be taken back lightly, `plain` is anything else. */
  readonly kind?: "primary" | "danger" | "plain" | "quiet";
  /** Set while the verb's work is running: the button is drawn busy with this word and cannot be pressed again. */
  readonly pending?: string;
  /**
   * A glyph drawn before the label, such as `<BookOpenIcon />` from `lucide-react`; the button sizes
   * a glyph that carries no size class of its own. Honoured wherever the kit draws a verb through
   * {@link RecordVerbButton}: a form section's `action`, a form's and a detail's `actions`, a
   * detail's and a tab's `verbs`, an empty state's `action`, an explanation card's `action`, an
   * action dialog's `leading` and `trailing`. A phone step's `primary` takes neither this nor
   * `iconOnly`.
   */
  readonly icon?: ReactNode;
  /**
   * Draws the verb as its `icon` alone, in the kit's icon-button form (the record head's
   * presentation controls: the verb's own variant at the `icon-sm` size). The label stays the
   * button's accessible name and is shown as its tooltip; a disabled verb's tooltip shows the label
   * over its reason. Ignored without an `icon`. Keep it for a verb whose glyph the reader already
   * knows beside its neighbours; a verb that cannot be taken back keeps its word.
   */
  readonly iconOnly?: boolean;
  /**
   * A footer's verb of lower importance: the first to go into the footer's 「⋯」 menu when the
   * footer is short of room.
   */
  readonly low?: boolean;
}

/**
 * A verb as a footer bar action: `primary` is the one to press first (filled), `danger` is hard to
 * take back (its label in the delete ink), anything else is plain.
 */
export function verbAsBarAction(verb: RecordVerb, index: number): ActionBarAction {
  return {
    key: `${index}:${verb.label}`,
    label: verb.label,
    icon: verb.icon,
    iconOnly: verb.iconOnly,
    onClick: verb.onClick,
    tone: verb.kind === "primary" ? "emphasis" : verb.kind === "danger" ? "caution" : "plain",
    disabled: Boolean(verb.disabled) || verb.pending !== undefined,
    disabledReason: verb.disabled,
    loading: verb.pending !== undefined,
    loadingText: verb.pending,
    low: verb.low,
  };
}

/** A verb as a footer bar's standard button (delete, commit or the way out). */
export function verbAsBarStandard(verb: RecordVerb): ActionBarStandard {
  return {
    label: verb.label,
    onClick: verb.onClick,
    disabled: Boolean(verb.disabled) || verb.pending !== undefined,
    disabledReason: verb.disabled,
    loading: verb.pending !== undefined,
    loadingText: verb.pending,
  };
}

const NOTICE_TONE: Record<RecordNotice["tone"], StatusTone> = {
  info: "info",
  warning: "warning",
  danger: "danger",
  success: "success",
};

/** The card kind of each tone that has one; `success` confirms something done and has none. */
const NOTICE_CARD_KIND: Partial<Record<RecordNotice["tone"], DismissibleNoticeKind>> = {
  info: "info",
  warning: "warning",
  danger: "danger",
};

/**
 * The notice keys a surface answers for: those of its raised notices that are drawn as cards.
 *
 * @param notices the notices the surface draws, in any number of lists
 * @returns the keys, without repeats
 */
export function standingNoticeKeys(...notices: readonly (readonly RecordNotice[] | undefined)[]): string[] {
  const keys = notices.flatMap((list) =>
    raisedRecordNotices(list).flatMap((notice) => (notice.noticeKey && NOTICE_CARD_KIND[notice.tone] ? [notice.noticeKey] : [])),
  );
  return [...new Set(keys)];
}

/**
 * The way back to a record notice the reader put away, drawn inside the modal surface (a drawer, a
 * dialog) that holds it.
 *
 * <p>A modal's overlay covers the page header and the control it draws for put-away cards, so a
 * card closed in a drawer would otherwise leave nothing the reader can press. This control sits in
 * the surface's own head, next to its close control, and answers only for the notices the surface
 * draws. It draws nothing while none of them is put away. The page header's control stays the way
 * back once the surface is closed.
 */
export function RecordNoticeMenu({ keys }: { readonly keys: readonly string[] }) {
  if (keys.length === 0) return null;
  return <NoticeMenu only={keys} />;
}

/**
 * The banner that answers a refused submit: the notice inside carries the alert role, once, and
 * when a new refusal arrives the focus moves to it and it is scrolled into view, so a refusal raised above the fold of
 * a long form is read and not missed. Drawn through {@link RecordNotices} like every other notice.
 *
 * @param refusal the object the refusal is held in; a new one is a new refusal and moves the focus again
 * @param title the headline, which says who refused (a check the page made, or the server)
 * @param body the sentence the refuser gave, when it did not name fields instead
 */
export function RefusalNotice({ refusal, title, body }: { readonly refusal: object; readonly title: string; readonly body?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    // A host with no layout (a server render, a bare DOM) has nothing to scroll.
    element.scrollIntoView?.({ block: "nearest" });
  }, [refusal]);
  return (
    <div ref={host} tabIndex={-1} data-record-refusal>
      <RecordNotices notices={[{ key: "submit-refused", tone: "danger", title, body }]} />
    </div>
  );
}

/**
 * Draws {@link RecordNotice}s, one under the other: a standing one (it names a `noticeKey`) as a
 * closable notice card, every other as a banner.
 */
export function RecordNotices({ notices }: { readonly notices?: readonly RecordNotice[] }) {
  const readRetry = useReadRetry();
  // A failed read is offered again where it is said; an action the screen gave the notice stands.
  const raised = raisedRecordNotices(notices).map((notice) => (notice.key === READ_FAILED_NOTICE_KEY && !notice.action && readRetry ? { ...notice, action: readRetry } : notice));
  if (raised.length === 0) return null;
  return (
    <>
      {raised.map((notice) => {
        const kind = notice.noticeKey ? NOTICE_CARD_KIND[notice.tone] : undefined;
        if (notice.noticeKey && kind) {
          return (
            <NoticeCard
              key={notice.key}
              noticeKey={notice.noticeKey}
              kind={kind}
              title={notice.title}
              hint={notice.body}
              actionLabel={notice.action?.onClick ? notice.action.label : undefined}
              onAction={notice.action?.onClick}
              // A record's notices are drawn inside a surface that closes (a drawer, a dialog), and
              // the put-away choice outlives it: the entry stays so the way back does too.
              retain
            />
          );
        }
        return (
          <AlertBanner
            key={notice.key}
            tone={NOTICE_TONE[notice.tone]}
            icon={NOTICE_ICON[notice.tone]}
            title={notice.title}
            subtitle={notice.body}
            bordered
            trailing={
              notice.action ? (
                <Button size="sm" variant="outline" onClick={notice.action.onClick}>
                  {notice.action.label}
                </Button>
              ) : undefined
            }
          />
        );
      })}
    </>
  );
}

/**
 * The sentence that says how to read a detail, a form or a dialog, drawn as a card: never bare text
 * under the rows. `plain` drops the frame and the icon where the note already sits inside a card
 * (an explanation card's lead); `icon` replaces the default info glyph, `null` draws none.
 */
export function RecordNote({ text, plain = false, icon }: { readonly text?: string; readonly plain?: boolean; readonly icon?: ReactNode | null }) {
  if (!text) return null;
  const glyph = plain || icon === null ? null : (icon ?? <InfoIcon aria-hidden />);
  return (
    <p {...slotAttributes(recordNoteStyle, { framed: !plain })}>
      {glyph ? <span className="inline-flex [&>svg]:size-full" {...slotAttributes(recordNoteIconStyle, {})}>{glyph}</span> : null}
      <span className="min-w-0">{text}</span>
    </p>
  );
}

/** A row of {@link RecordVerb} buttons; `end` pushes them to the trailing edge. */
export function RecordVerbs({ verbs, end = false }: { readonly verbs?: readonly RecordVerb[]; readonly end?: boolean }) {
  if (!verbs || verbs.length === 0) return null;
  return (
    <Flex gap="xs" wrap justify={end ? "end" : "start"}>
      {verbs.map((verb) => (
        <RecordVerbButton key={verb.label} verb={verb} />
      ))}
    </Flex>
  );
}

/** How long a disabled verb's reason stays up after a press, unless pressed again. */
const REASON_PINNED_MS = 3000;

/**
 * One {@link RecordVerb}.
 *
 * <p>A disabled verb says why in a tooltip, so a row of commands stays one row whatever each
 * of them is waiting for. The reason opens on a hover, on the focus and on a press: a press that
 * found no answer is the moment a reader asks why, and a touch screen has no hover. A pressed
 * reason stays up for {@link REASON_PINNED_MS} or until the verb is pressed again. A disabled
 * button takes no pointer, so the wrapper carries the hover, the focus and the press, and the
 * reason reaches a reader who uses none of them as the wrapper's description.
 *
 * <p>An icon-only verb is named by its label, which its tooltip also shows: over the reason when
 * the verb is disabled, since the glyph alone does not say which verb is waiting.
 */
export function RecordVerbButton({ verb }: { readonly verb: RecordVerb }) {
  const variant = verb.kind === "primary" ? "primary" : verb.kind === "danger" ? "destructive" : verb.kind === "quiet" ? "ghost" : "outline";
  const iconOnly = Boolean(verb.iconOnly && verb.icon);
  const button = (
    <Button
      size={iconOnly ? "icon-sm" : "sm"}
      variant={variant}
      onClick={verb.onClick}
      disabled={Boolean(verb.disabled) || verb.pending !== undefined}
      loading={verb.pending !== undefined}
      loadingText={verb.pending}
      aria-label={iconOnly ? verb.label : undefined}
    >
      {verb.icon}
      {iconOnly ? null : verb.label}
    </Button>
  );
  if (!verb.disabled) {
    if (!iconOnly) return button;
    // Its own provider, as the framework's tree draws its icon buttons: a verb drawn outside the
    // console's providers (a form in a story, a dialog in a test) still shows its name.
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent>{verb.label}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  return (
    // Its own provider for the same reason as above: the reason shows wherever the verb is drawn.
    <TooltipProvider>
      <BlockedVerb verb={verb} iconOnly={iconOnly}>
        {button}
      </BlockedVerb>
    </TooltipProvider>
  );
}

/** A disabled verb's button inside the wrapper that opens its reason. */
function BlockedVerb({ verb, iconOnly, children }: { readonly verb: RecordVerb; readonly iconOnly: boolean; readonly children: ReactNode }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = () => {
    clearTimeout(timer.current);
    if (pinned) {
      setPinned(false);
      return;
    }
    setPinned(true);
    timer.current = setTimeout(() => setPinned(false), REASON_PINNED_MS);
  };
  return (
    <Tooltip open={hovered || pinned} onOpenChange={setHovered}>
      <TooltipTrigger asChild>
        <span tabIndex={0} aria-description={verb.disabled} className="inline-flex cursor-not-allowed" onClick={press} {...slotAttributes(verbBlockedStyle, {})}>
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent {...partAttributes(verbReasonStyle, {})}>
        <InfoIcon aria-hidden {...slotAttributes(verbReasonIconStyle, {})} />
        {iconOnly ? (
          <Stack gap="none">
            <span>{verb.label}</span>
            <span>{verb.disabled}</span>
          </Stack>
        ) : (
          <span>{verb.disabled}</span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
