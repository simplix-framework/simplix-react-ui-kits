import type { ReactNode } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { slotAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import { fieldPreviousStyle } from "./record-form-changes.style";

/**
 * The amount a number field held when the form opened, drawn before its input as struck-through
 * text and an arrow. The struck text is not read by every assistive technology, so a hidden
 * sentence with the same value carries `id` for the input's `aria-describedby`.
 *
 * <p>It is drawn in a box that holds the input whether or not there is a previous value, and draws
 * nothing while there is none: the box is there before the first change, so the input the reader is
 * typing into keeps its place (and its focus) when the value appears.
 */
export function RecordPreviousValue({ id, previous }: { readonly id: string; readonly previous: { readonly amount: number | null; readonly unit: string } | undefined }): ReactNode {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  if (!previous) return null;
  const text = previous.amount === null ? t("recordForm.notSet") : t("recordForm.previousAmount", { amount: previous.amount, unit: previous.unit });
  return (
    <span {...slotAttributes(fieldPreviousStyle, {})}>
      <del>{text}</del>
      <span aria-hidden="true">→</span>
      <span id={id} className="sr-only">
        {t("recordForm.previousValue", { value: text })}
      </span>
    </span>
  );
}
