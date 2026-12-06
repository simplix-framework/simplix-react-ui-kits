import type { ReactNode } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { slotAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import { fieldPreviousStyle } from "./record-form-changes.style";

/**
 * The amount a number field held when the form opened, drawn before its input as struck-through
 * text and an arrow. The struck text is not read by every assistive technology, so a hidden
 * sentence with the same value carries `id` for the input's `aria-describedby`.
 */
export function RecordPreviousValue({ id, previous }: { readonly id: string; readonly previous: { readonly amount: number | null; readonly unit: string } }): ReactNode {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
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
