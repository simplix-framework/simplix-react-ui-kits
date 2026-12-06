import type { ReactNode } from "react";
import { InfoIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import { fieldInfoBodyStyle, fieldInfoCheckStyle, fieldInfoStyle } from "./record-field-info.style";
import type { RecordFieldInfo } from "./record-form-types";

const MARKS = { met: "✔", unmet: "✖", warning: "⚠" } as const;
const WORDS = { met: "recordForm.infoMet", unmet: "recordForm.infoUnmet", warning: "recordForm.infoWarning" } as const;

/** Props for {@link RecordFieldInfoButton}. */
export interface RecordFieldInfoButtonProps {
  /** The field's name, which names the button. */
  readonly label: string;
  readonly info: RecordFieldInfo;
  /** Whether the field shows an error, which gives the button the alert tone. */
  readonly alerted: boolean;
}

/**
 * The button beside a field's name that opens a short explanation: a press opens it, Escape closes
 * it and returns the focus to the button. Each check carries its mark and a hidden word, so a
 * reader hears the condition and whether it is met.
 */
export function RecordFieldInfoButton({ label, info, alerted }: RecordFieldInfoButtonProps): ReactNode {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" size="icon-xs" variant="outline" aria-label={t("recordForm.infoOf", { label })} {...partAttributes(fieldInfoStyle, { alerted: alerted ? true : undefined })}>
          <InfoIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label={t("recordForm.infoOf", { label })} {...partAttributes(fieldInfoBodyStyle, {})}>
        {info.text ? <p>{info.text}</p> : null}
        {info.checks && info.checks.length > 0 ? (
          <ul>
            {info.checks.map((check, at) => (
              // A check has no identity but its place: two may share a label.
              // oxlint-disable-next-line no-array-index-key
              <li key={at} {...slotAttributes(fieldInfoCheckStyle, { state: check.state })}>
                <span aria-hidden="true">{MARKS[check.state]}</span>
                <span>{check.label}</span>
                <span className="sr-only">{t(WORDS[check.state])}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
