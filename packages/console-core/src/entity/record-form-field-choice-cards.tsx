import { useId } from "react";
import { FieldWrapper, RadioGroup, RadioGroupItem } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import type { Common, FieldOf } from "./record-form-field-parts";
import { cardsDescription } from "./record-form-rules";
import { choiceCardDescriptionStyle, choiceCardLabelStyle, choiceCardRadioStyle, choiceCardsFrameStyle, choiceCardsStyle, choiceCardStyle, choiceCardTitleStyle } from "./record-form.style";
import { RecordBadgeView } from "./record-value";

/**
 * A `radio` field with `cards`: the options as a grid of cards, each a label over what choosing it
 * means. It is the framework's radio group underneath, so it is one tab stop, the arrow keys move
 * the choice, and the field keeps its label, required mark and error through the field wrapper.
 * Each card holds its radio, named by the label and described by the description, and a press
 * anywhere on the card chooses it.
 */
export function ChoiceCardsField({ field, common, value, onChange }: { readonly field: FieldOf<"radio">; readonly common: Common; readonly value: string; readonly onChange: (next: string) => void }) {
  const id = useId();
  return (
    <FieldWrapper {...common} description={cardsDescription(common.description, field.options)}>
      {({ labelId, describedBy: fieldDescribedBy }) => (
        <div {...slotAttributes(choiceCardsFrameStyle, {})}>
          <RadioGroup
            value={value}
            onValueChange={onChange}
            disabled={Boolean(common.disabled)}
            aria-labelledby={labelId}
            aria-describedby={fieldDescribedBy}
            aria-label={field.labelHidden ? common.label : undefined}
            {...partAttributes(choiceCardsStyle, { count: cardCount(field.options.length) })}
          >
            {field.options.map((option, at) => {
              const labelOf = `${id}-${at}-label`;
              const descriptionOf = `${id}-${at}-description`;
              const badgeOf = `${id}-${at}-badge`;
              const describedBy = [option.badge ? badgeOf : undefined, option.description ? descriptionOf : undefined].filter(Boolean).join(" ") || undefined;
              const labelNode = (
                <span id={labelOf} {...slotAttributes(choiceCardLabelStyle, {})}>
                  {option.label}
                </span>
              );
              return (
                <label key={option.value} {...slotAttributes(choiceCardStyle, { chosen: option.value === value })}>
                  <RadioGroupItem value={option.value} disabled={option.disabled ? true : undefined} aria-labelledby={labelOf} aria-describedby={describedBy} {...partAttributes(choiceCardRadioStyle, {})} />
                  {option.badge ? (
                    <span {...slotAttributes(choiceCardTitleStyle, {})}>
                      {labelNode}
                      <span id={badgeOf}>
                        <RecordBadgeView badge={option.badge} />
                      </span>
                    </span>
                  ) : (
                    labelNode
                  )}
                  {option.description ? (
                    <span id={descriptionOf} {...slotAttributes(choiceCardDescriptionStyle, {})}>
                      {option.description}
                    </span>
                  ) : null}
                </label>
              );
            })}
          </RadioGroup>
        </div>
      )}
    </FieldWrapper>
  );
}

/** The `count` of the card grid: the number of cards up to four, `more` past that. */
function cardCount(length: number): "1" | "2" | "3" | "4" | "more" {
  if (length <= 1) return "1";
  if (length === 2) return "2";
  if (length === 3) return "3";
  if (length === 4) return "4";
  return "more";
}
