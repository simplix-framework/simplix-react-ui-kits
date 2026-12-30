import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "@simplix-react/i18n/react";
import { ActionBar, CrudDetail, DetailFieldWrapper, Dialog, DialogFooter, DialogHeader, DialogTitle, Flex, Stack, Stepline, useHoldRecordPlace, useUnsavedChanges } from "@simplix-react/ui";

import { useActionConfirm } from "../entity/action-confirm";
import { PACKAGE_NAMESPACE } from "../entity/locales";
import { RecordNote, RecordNoticeMenu, RecordNotices, RefusalNotice, standingNoticeKeys, verbAsBarAction, type RecordNotice, type RecordVerb } from "../entity/record-blocks";
import { RecordComparison } from "../entity/record-comparison";
import type { RecordSection } from "../entity/record-detail";
import { fieldLabelsOf, initialValues, RecordFormSections, refusalOf, refusalStandsAlone, useRecordFormValues, valuesChanged, type RecordFormProps, type RecordFormSection } from "../entity/record-form";
import { RecordValueView } from "../entity/record-value";
import { useSubmitRefusal } from "../entity/submit-refusal";
import { useUnsavedInput } from "../entity/unsaved-input";
import { BoundedDialogContent } from "../layout/bounded-dialog-content";

/** One step of what the decision sets in motion. */
export interface ActionStep {
  readonly key: string;
  readonly label: string;
}

/** Props for {@link ActionDialog}. */
export interface ActionDialogProps {
  readonly title: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** What the reader must know before deciding, loudest first. */
  readonly notices?: readonly RecordNotice[];
  /** What was asked: who, what, until when, why. */
  readonly sections?: readonly RecordSection[];
  /** What the decider sets. */
  readonly fields?: readonly RecordFormSection[];
  /**
   * Tells the screen the values the decider holds, as they change, where what is asked next
   * follows them (the settings of the service chosen): the screen answers with other `fields`.
   * The values stay the dialog's; the screen only reads them here.
   */
  readonly onValuesChange?: (values: Readonly<Record<string, unknown>>) => void;
  /**
   * What a change of one field writes into others, as {@link RecordFormProps.derive} does in a form:
   * one press that ticks every person listed. Called with the values as the change leaves them and
   * the key of the field that changed, it returns the fields to overwrite, or nothing.
   */
  readonly derive?: RecordFormProps["derive"];
  /** Where the request stands, with the step being decided now. */
  readonly steps?: { readonly items: readonly ActionStep[]; readonly current: string; readonly done?: readonly string[] };
  readonly note?: string;
  /** Verbs ahead of the decision in the footer's leading group: going back a step, refusing. */
  readonly leading?: readonly RecordVerb[];
  /** Verbs after the decision in the footer's leading group. */
  readonly trailing?: readonly RecordVerb[];
  /**
   * Whether leaving with typed input asks first. `false` where the input only confirms the decision (a
   * name typed out before a removal): leaving loses nothing, so the dialog closes at once.
   */
  readonly guardInput?: boolean;
  /**
   * What is asked before the dialog closes over typed input, in place of the words of an unsaved form.
   * For a dialog over a form: 「저장하지 않은 변경사항이 사라집니다」 leaves open whether the form under it is
   * lost too. Leaving the page itself keeps the words of the form, since both are lost then.
   */
  readonly leaveQuestion?: { readonly title: string; readonly description: string; readonly confirmLabel: string; readonly cancelLabel: string };
  /**
   * Whether what the server refused the decision over is known to have changed since, by a read the
   * screen made after the refusal. The refusal then goes, or it would stand beside a screen that says
   * something else. A refusal that marks fields stays with them.
   */
  readonly refusalSettled?: boolean;
  /** The word on the button that closes without acting; the default is the common 「취소」, which a cancel command's own label would echo. */
  readonly closeLabel?: string;
  /**
   * The button that finishes the dialog, drawn last: it checks the required fields and hands the
   * entered values over, and the dialog closes when it returns.
   */
  readonly submit?: {
    readonly label: string;
    readonly kind?: "primary" | "danger";
    /**
     * Where the button stands. `action` (the default) is the dialog's own decision, leading the
     * footer; `delete` and `save` are the footer's standard group, beside the close.
     */
    readonly role?: "action" | "delete" | "save";
    /** Why the decision cannot be made yet, beyond an empty required field; drawn under the button. */
    readonly disabled?: string;
    /** The word on the button while a returned promise is pending; the default is the kit's own running word. */
    readonly runningLabel?: string;
    /**
     * Runs the decision. A returned promise holds the dialog open, with the button busy and nothing
     * able to close it, until it settles: it closes when the promise resolves, and when it rejects
     * the dialog stays with what the decider typed and says why the server refused. Returning
     * nothing closes the dialog at once, as before.
     */
    readonly onSubmit: (values: Readonly<Record<string, unknown>>) => void | Promise<unknown>;
  };
}

/** What {@link settleSubmit} tells its caller as the decision runs. */
export interface SubmitSettling {
  /** Called with true while a returned promise is pending and false once it settles. */
  readonly pending: (pending: boolean) => void;
  /** The decision went through: the dialog may close. */
  readonly done: () => void;
  /** The decision was refused, with whatever the rejection carried. */
  readonly refused: (error: unknown) => void;
}

/**
 * Runs a decision and follows it: a plain return is done at once, a throw is refused, and a promise
 * is pending until it settles, then done on success and refused on rejection.
 *
 * @param send runs the decision's `onSubmit`
 * @param on what to do as it moves
 */
export function settleSubmit(send: () => void | Promise<unknown>, on: SubmitSettling): void {
  let sent: void | Promise<unknown>;
  try {
    sent = send();
  } catch (error) {
    on.refused(error);
    return;
  }
  if (!sent || typeof (sent as Promise<unknown>).then !== "function") {
    on.done();
    return;
  }
  on.pending(true);
  (sent as Promise<unknown>).then(
    () => {
      on.pending(false);
      on.done();
    },
    (error: unknown) => {
      on.pending(false);
      on.refused(error);
    },
  );
}

/**
 * A decision on a request: what was asked, what the decider sets, where it stands, and the verbs
 * that refuse or grant it.
 *
 * <p>The foot always offers 「취소」 first, so leaving without deciding never means pressing the
 * main button. The main button is named by the command it runs (`submit.label`), and while a
 * required field is empty, or the caller gives a reason, it is drawn disabled and shows the reason
 * in a tooltip on a hover, the focus or a press.
 */
export function ActionDialog(props: ActionDialogProps) {
  // Held here, above the body that mounts with each opening, so the root's own ways of closing
  // (its close mark) are held too while a decision is on its way to the server.
  const [pending, setPending] = useState(false);
  // The body owns the typed values, so it says how a close is asked: leaving a form with typed input
  // asks first, whichever way the root closes (Escape, a press outside, the close mark).
  const requestClose = useRef<(() => void) | undefined>(undefined);
  // The record under it keeps its place while it is open: in another place it would open anew, without this dialog.
  useHoldRecordPlace(props.open);
  return (
    <Dialog open={props.open} onOpenChange={(open) => (open ? props.onOpenChange(open) : pending ? undefined : requestClose.current ? requestClose.current() : props.onOpenChange(open))}>
      {/* The body mounts with each opening, so the fields start from their initial values every time
          rather than holding what the last submit or cancel left in them. */}
      {props.open ? <ActionDialogBody {...props} pending={pending} setPending={setPending} requestClose={requestClose} /> : null}
    </Dialog>
  );
}

function ActionDialogBody({
  title,
  onOpenChange,
  notices,
  sections,
  fields = [],
  steps,
  note,
  leading = [],
  trailing = [],
  submit,
  closeLabel,
  guardInput = true,
  leaveQuestion,
  refusalSettled,
  onValuesChange,
  derive,
  pending,
  setPending,
  requestClose,
}: ActionDialogProps & { readonly pending: boolean; readonly setPending: (pending: boolean) => void; readonly requestClose: { current: (() => void) | undefined } }) {
  const { t } = useTranslation(`${PACKAGE_NAMESPACE}/features`);
  const { t: tUi } = useTranslation("simplix/ui");
  const form = useRecordFormValues(fields, derive);
  // The screen is told the values after the render that holds them, by whichever callback it passes now.
  const told = useRef(onValuesChange);
  told.current = onValuesChange;
  useEffect(() => {
    told.current?.(form.values);
  }, [form.values]);
  // Leaving with typed input asks first, by the cancel button or any other way the root closes, and
  // closing the tab warns too. A decision on its way to the server is not unsaved, so it never asks.
  const [baseline] = useState(() => initialValues(fields));
  // Pressing the main button is a decision, not leaving: the guard stands down before the decision
  // runs, so a decision that moves the address itself (a choice that opens a form on a new address)
  // is not held by it. A refusal brings the guard back, since the typed input is still there.
  const [deciding, setDeciding] = useState(false);
  const typed = guardInput && valuesChanged(baseline, form.values);
  useUnsavedInput(typed);
  const dirty = typed && !pending && !deciding;
  const { guardedNavigate, dialog: unsavedDialog } = useUnsavedChanges({ isDirty: dirty });
  const leaving = useActionConfirm<true>({
    title: leaveQuestion?.title ?? "",
    description: leaveQuestion?.description ?? "",
    confirmLabel: leaveQuestion?.confirmLabel ?? "",
    runningLabel: leaveQuestion?.confirmLabel ?? "",
    cancelLabel: leaveQuestion?.cancelLabel ?? "",
    onConfirm: () => onOpenChange(false),
  });
  const leave = () => (leaveQuestion && dirty ? leaving.request(true) : guardedNavigate(() => onOpenChange(false)));
  useEffect(() => {
    requestClose.current = leave;
    return () => {
      requestClose.current = undefined;
    };
  });
  const { refusal, start: startSubmit, clear: clearRefusal } = useSubmitRefusal(form.values);
  const settled = refusalSettled === true && refusal !== undefined && refusalStandsAlone(refusal);
  useEffect(() => {
    if (settled) clearRefusal();
  }, [settled, clearRefusal]);
  const noticeKeys = standingNoticeKeys(notices);
  // A file on its way or one that could not be uploaded is in no value yet, so the decision would go out without it.
  const unsettled = form.uploading ? t("recordForm.uploadHold") : form.failedKeys.size > 0 ? t("recordForm.errors.uploadFailed") : undefined;
  const blocked = submit?.disabled ?? unsettled ?? (form.missing.length > 0 ? t("recordForm.fillBeforeSubmit", { count: form.missing.length }) : undefined);
  return (
    <>
      <BoundedDialogContent
        width="lg"
        // A decision on its way to the server is not abandoned by a stray press or the Escape key.
        onEscapeKeyDown={(event) => pending && event.preventDefault()}
        onInteractOutside={(event) => pending && event.preventDefault()}
      >
        <DialogHeader>
          {noticeKeys.length > 0 ? (
            // The overlay covers the page header's control for put-away notices, so the dialog's own
            // head carries the way back to the ones it draws.
            <Flex align="center" justify="between" gap="sm">
              <DialogTitle>{title}</DialogTitle>
              <RecordNoticeMenu keys={noticeKeys} />
            </Flex>
          ) : (
            <DialogTitle>{title}</DialogTitle>
          )}
        </DialogHeader>
        <Stack gap="sm">
          {refusal && refusalStandsAlone(refusal) ? <RefusalNotice refusal={refusal} title={t(refusal.failure ? "actionDialog.unconfirmed" : refusal.source === "client" ? "actionDialog.refusedCheck" : "actionDialog.refused")} body={refusal.message} /> : null}
          <RecordNotices notices={notices} />
          {sections?.map((section) => (
            <CrudDetail.Section key={section.key} title={section.title} variant="flat" layout="two-column">
              {section.fields.map((field) => (
                <DetailFieldWrapper key={field.label} label={field.label} layout="inline" className={field.wide ? "col-span-full" : undefined}>
                  <RecordValueView value={field.value} label={field.label} />
                </DetailFieldWrapper>
              ))}
              {section.comparison ? <RecordComparison {...section.comparison} /> : null}
            </CrudDetail.Section>
          ))}
          {fields.length > 0 ? <RecordFormSections sections={fields} form={form} flat refusal={refusal} /> : null}
          {steps ? <Stepline items={steps.items.map((step) => ({ key: step.key, label: step.label }))} current={steps.current} completedKeys={steps.done ? [...steps.done] : undefined} /> : null}
          <RecordNote text={note} />
        </Stack>
        <DialogFooter>
          {(() => {
            const run = () => {
              if (!submit) return;
              const refuse = startSubmit();
              const values = form.values;
              // The render that switches the guard off happens before the decision runs.
              flushSync(() => setDeciding(true));
              settleSubmit(() => submit.onSubmit(values), {
                pending: setPending,
                done: () => onOpenChange(false),
                // The typed reason stays in the form, which this dialog still holds.
                refused: (error) => {
                  setDeciding(false);
                  const keys = fields.flatMap((section) => section.fields.map((field) => field.key));
                  const refused = refusalOf(error, keys, fieldLabelsOf(fields), undefined, t);
                  refuse(error, refused, values);
                  // The first field to change takes the reader, as in a form.
                  const first = keys.find((key) => refused.fields[key] !== undefined);
                  if (first !== undefined) form.reveal(first);
                },
              });
            };
            const busy = pending ? (submit?.runningLabel ?? t("actionDialog.running")) : undefined;
            const standard = submit
              ? { label: submit.label, onClick: run, disabled: Boolean(blocked) || pending, disabledReason: blocked, loading: pending, loadingText: busy }
              : undefined;
            const role = submit?.role ?? "action";
            // A delete or a save is the standard group's; any other decision is the dialog's own
            // action and leads, after the verbs that go back, filled unless it is hard to take back.
            const lead =
              submit && role === "action"
                ? [{ key: "submit", label: submit.label, onClick: run, tone: submit.kind === "danger" ? ("caution" as const) : ("emphasis" as const), disabled: Boolean(blocked) || pending, disabledReason: blocked, loading: pending, loadingText: busy }]
                : [];
            return (
              <ActionBar
                actions={[...leading.map(verbAsBarAction), ...lead, ...trailing.map((verb, i) => verbAsBarAction(verb, leading.length + 1 + i))]}
                remove={role === "delete" ? standard : undefined}
                confirm={role === "save" ? standard : undefined}
                exit={{ label: closeLabel ?? tUi("common.cancel"), onClick: leave, disabled: pending }}
              />
            );
          })()}
        </DialogFooter>
      </BoundedDialogContent>
      {unsavedDialog}
      {leaveQuestion ? leaving.dialog : null}
    </>
  );
}
