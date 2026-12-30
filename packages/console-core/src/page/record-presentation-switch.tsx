import { useState } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { ConfirmDialog } from "@simplix-react/ui";

import { dropsInputOnSwitch } from "../entity/unsaved-input";
import type { CrudPagePresentation } from "./crud-page";
import { DetailPresentationSwitch, type DetailPresentationSwitchProps } from "./detail-presentation-switch";

/**
 * The presentation switch in the head of an open record. A switch mounts the record anew, so where a
 * form in it holds input that would go with it, the reader is asked first, in the words of the
 * question on closing the record. What outlives the switch (`useKeptRecordState`) asks nothing.
 *
 * <p>A form that stands in the record's place hands the page's switch on with a question of its own,
 * so this one is for the record alone.
 */
export function RecordPresentationSwitch(props: DetailPresentationSwitchProps) {
  const { t } = useTranslation("simplix/ui");
  const [asked, setAsked] = useState<CrudPagePresentation>();
  const pick = (next: CrudPagePresentation): void => {
    if (next !== props.value && dropsInputOnSwitch()) setAsked(next);
    else props.onChange(next);
  };
  return (
    <>
      <DetailPresentationSwitch {...props} onChange={pick} />
      <ConfirmDialog
        open={asked !== undefined}
        onOpenChange={(open) => {
          if (!open) setAsked(undefined);
        }}
        title={t("common.unsavedTitle")}
        description={t("common.unsavedDescription")}
        confirmLabel={t("common.discard")}
        cancelLabel={t("common.keepEditing")}
        destructive
        onConfirm={() => {
          setAsked(undefined);
          if (asked) props.onChange(asked);
        }}
      />
    </>
  );
}
