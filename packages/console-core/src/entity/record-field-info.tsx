import type { ReactNode } from "react";
import { InfoIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import { Popover, PopoverContent, PopoverTrigger } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { NoticeControlButton } from "../notice/notice-control-button";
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
  /** Whether the field shows an error, which tints the button's glyph at the `danger` tone. */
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
        {/* The kit's info control, the one the page header draws for its `info` notices, so a reader
            meets one look for 「there is more to read here」. An error on the field tints its glyph
            at `danger`, as the header tints its `danger` control. */}
        <NoticeControlButton
          icon={InfoIcon}
          tint={alerted ? "danger" : undefined}
          aria-label={t("recordForm.infoOf", { label })}
          {...partAttributes(fieldInfoStyle, { alerted: alerted ? true : undefined })}
        />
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
