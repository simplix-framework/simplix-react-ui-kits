import type { ReactNode } from "react";
import { Button, StatusBadge } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import {
  stageBandCountStyle,
  stageBandOfStyle,
  stageBandStyle,
  stageBandTitleStyle,
  stageBoardStyle,
  stageCardFrameStyle,
  stageCardHeadStyle,
  stageCardMoreStyle,
  stageCardMovedStyle,
  stageCardNoteStyle,
  stageCardStyle,
  stageCardSubStyle,
  stageCardTitleStyle,
  stageCardWhenStyle,
  stageColumnStyle,
  stageEmptyStyle,
  stageFootStyle,
  stageListStyle,
  stagePriorityItemStyle,
  stagePriorityListStyle,
  stagePriorityNoneStyle,
  stagePriorityStyle,
  stagePriorityTitleStyle,
} from "./stage-board.style";

/** One item on a stage of the board. */
export interface StageCard {
  readonly key: string;
  /** What the item is called. */
  readonly title: string;
  /** How many more the item holds beside the one it is called by (「외 2명」). */
  readonly more?: string;
  /** When the item is due, as the caller words it. */
  readonly when?: string;
  /** Whether the due time is what makes the item pressing; it is then drawn strong. */
  readonly whenStrong?: boolean;
  /** Whom the item belongs to, with the mark the caller draws before it. */
  readonly sub?: { readonly icon?: ReactNode; readonly text: string };
  /** What the item is about. */
  readonly note?: string;
  /** Why the item is pressing, as a tag over its title. */
  readonly tag?: string;
  /** Whether something on the item waits to be done; its left edge then says so. */
  readonly alert?: boolean;
  /** Whether the chosen view leaves the item out: it stays in place, faded. */
  readonly dimmed?: boolean;
  /** The mark of an item that changed stage a moment ago (「방금 이동」); absent, it did not. */
  readonly moved?: string;
  /** Whether the item is the one open over the board. */
  readonly selected?: boolean;
  /** Opens the item. */
  readonly onOpen: () => void;
}

/** One stage of the flow, with the items that stand in it. */
export interface StageColumn {
  readonly key: string;
  readonly label: string;
  /** What the stage means, shown on pointing at its band. */
  readonly tip?: string;
  /** How many stand in the stage, or how many of them the chosen view counts; `null` while the question it answers is being read, drawn as a dash. */
  readonly count: number | null;
  /** The whole of the stage, where the count is a part of it. */
  readonly of?: number;
  /** Whether the count changed a moment ago; it is then drawn rolling in once. */
  readonly rolled?: boolean;
  readonly cards: readonly StageCard[];
  /** What the stage says when it lists nothing. */
  readonly empty: string;
  /** The last item of a stage that holds more than it lists: the notice and the way to the rest. */
  readonly foot?: { readonly text: string; readonly action: { readonly label: string; readonly icon?: ReactNode; readonly onClick: () => void } };
}

/** Props for {@link StageBoard}. */
export interface StageBoardProps {
  /** What the board is called for a screen reader. */
  readonly label: string;
  /** The stages, in the order of the flow. */
  readonly columns: readonly StageColumn[];
  /** Changes whenever a new set of rolled counts lands, so a count that rolls twice replays. */
  readonly motionKey?: number;
}

const SHADES = ["1", "2", "3"] as const;

/** The band's shade for the stage at `index` of `count`: deeper along the flow, the last in the accent. */
function shadeOf(index: number, count: number): "1" | "2" | "3" | "end" {
  if (count > 1 && index === count - 1) return "end";
  return SHADES[Math.min(index, SHADES.length - 1)];
}

/** The band's outline for the stage at `index` of `count`. */
function placeOf(index: number, count: number): "first" | "middle" | "last" | "only" {
  if (count === 1) return "only";
  if (index === 0) return "first";
  return index === count - 1 ? "last" : "middle";
}

/**
 * Items of one kind across the stages of the flow they pass through, a column per stage: a band
 * that names the stage and counts it, pointing at the next, over the items that stand there.
 *
 * <p>The bands keep the flow readable as a line while the columns under them fill and empty: the
 * shade deepens toward the last stage, which alone takes the accent. A card says what the item is
 * called, when it is due, whom it belongs to and what it is about, and opens the item; what is
 * left to do on it is read in the item itself. A view that leaves a card out fades it in place, so
 * the columns keep their order and their length while the reader switches views. The columns keep
 * a least width, and the frame the board is put in scrolls sideways under it. The board names that
 * frame and each stage's list as areas that scroll, so a board a record took the place of comes back
 * at the stage and the card it was left at.
 */
export function StageBoard({ label, columns, motionKey = 0 }: StageBoardProps) {
  return (
    // raw layout: an ordered list of stage columns of equal width
    <ol aria-label={label} data-scroll-place="stage-board" className="grid min-h-min flex-1 list-none grid-flow-col auto-cols-fr" {...slotAttributes(stageBoardStyle, {})}>
      {columns.map((column, index) => {
        const shade = shadeOf(index, columns.length);
        return (
          // raw layout: a column is an item of the stage list
          <li key={column.key} className="flex min-h-min min-w-0 flex-col" {...slotAttributes(stageColumnStyle, {})}>
            <div title={column.tip} className="flex w-full items-center" {...slotAttributes(stageBandStyle, { shade, place: placeOf(index, columns.length) })}>
              <h3 className="min-w-0 flex-1 truncate" {...slotAttributes(stageBandTitleStyle, {})}>
                {column.label}
              </h3>
              <span className="inline-flex shrink-0 items-baseline">
                <span key={column.rolled ? `roll-${motionKey}` : "count"} className="inline-block" {...slotAttributes(stageBandCountStyle, { rolled: Boolean(column.rolled) })}>
                  {column.count ?? "-"}
                </span>
                {column.of === undefined || column.count === null ? null : <span {...slotAttributes(stageBandOfStyle, {})}>/{column.of}</span>}
              </span>
            </div>
            {/* raw layout: the cards are a list that scrolls within the column; size containment
                keeps the cards out of its least height, so the board is as tall as its frame */}
            <ul aria-label={column.label} data-scroll-place={`stage:${column.key}`} className="flex flex-1 list-none flex-col overflow-y-auto overscroll-contain contain-size" {...slotAttributes(stageListStyle, { shade })}>
              {column.cards.length === 0 ? <li className="flex shrink-0 grow flex-col items-center justify-center" {...slotAttributes(stageEmptyStyle, {})}>{column.empty}</li> : column.cards.map((card) => <StageCardItem key={card.key} card={card} />)}
              {column.foot ? (
                <li className="flex shrink-0 flex-col items-center" {...slotAttributes(stageFootStyle, {})}>
                  <span>{column.foot.text}</span>
                  <Button type="button" variant="outline" size="sm" onClick={column.foot.action.onClick}>
                    {column.foot.action.icon}
                    {column.foot.action.label}
                  </Button>
                </li>
              ) : null}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

function StageCardItem({ card }: { readonly card: StageCard }) {
  return (
    <li className="shrink-0" data-focus-key={`stage-board/${card.key}`} {...slotAttributes(stageCardFrameStyle, { dimmed: Boolean(card.dimmed) })}>
      <button
        type="button"
        aria-current={card.selected ? "true" : undefined}
        onClick={card.onOpen}
        className="relative flex w-full flex-col"
        {...slotAttributes(stageCardStyle, { alert: Boolean(card.alert), selected: Boolean(card.selected), moved: Boolean(card.moved) })}
      >
        {card.tag ? (
          <span className="self-start">
            <StatusBadge tone="warning" label={card.tag} />
          </span>
        ) : null}
        {card.moved ? (
          <span className="self-start" {...slotAttributes(stageCardMovedStyle, {})}>
            {card.moved}
          </span>
        ) : null}
        <span className="flex min-w-0 items-center" {...slotAttributes(stageCardHeadStyle, {})}>
          <span className="min-w-0 truncate" {...slotAttributes(stageCardTitleStyle, {})}>
            {card.title}
          </span>
          {card.more ? (
            <span className="shrink-0" {...slotAttributes(stageCardMoreStyle, {})}>
              {card.more}
            </span>
          ) : null}
          {card.when ? (
            <span className="shrink-0 whitespace-nowrap" {...slotAttributes(stageCardWhenStyle, { strong: Boolean(card.whenStrong) })}>
              {card.when}
            </span>
          ) : null}
        </span>
        {card.sub ? (
          <span className="flex min-w-0 items-center" {...slotAttributes(stageCardSubStyle, {})}>
            {card.sub.icon}
            <span className="min-w-0 truncate">{card.sub.text}</span>
          </span>
        ) : null}
        {card.note ? (
          <span className="min-w-0 truncate" {...slotAttributes(stageCardNoteStyle, {})}>
            {card.note}
          </span>
        ) : null}
      </button>
    </li>
  );
}

/** One item to look at first: why it is pressing, and what it is. */
export interface StagePriorityItem {
  readonly key: string;
  readonly tag: string;
  readonly text: string;
  readonly onOpen: () => void;
}

/** Props for {@link StagePriority}. */
export interface StagePriorityProps {
  /** The strip's title, with the count where there is one (「우선 확인 5」). */
  readonly title: string;
  /** The first of the pressing items, in the board's order. */
  readonly items: readonly StagePriorityItem[];
  /** The press that shows the rest, where there are more than the strip lists (「외 2건」). */
  readonly more?: { readonly label: string; readonly onClick: () => void };
  /** What the strip says when nothing is pressing. */
  readonly empty: string;
}

/**
 * The items of a board to look at first, as a strip over it: each one a pill with why it is
 * pressing and what it is, opening the item. With none it says so, rather than leaving a gap the
 * reader has to interpret.
 */
export function StagePriority({ title, items, more, empty }: StagePriorityProps) {
  return (
    <section aria-label={title} className="flex shrink-0 flex-wrap items-center" {...slotAttributes(stagePriorityStyle, {})}>
      <h3 className="whitespace-nowrap" {...slotAttributes(stagePriorityTitleStyle, {})}>
        {title}
      </h3>
      {items.length > 0 || more ? (
        // raw layout: the items are a list that wraps them at their own width
        <ul className="flex min-w-0 flex-1 list-none flex-wrap" {...slotAttributes(stagePriorityListStyle, {})}>
          {items.map((item) => (
            <li key={item.key} className="min-w-0 max-w-full">
              <button type="button" className="inline-flex max-w-full items-center whitespace-nowrap" onClick={item.onOpen} {...slotAttributes(stagePriorityItemStyle, { quiet: false })}>
                <StatusBadge tone="warning" label={item.tag} />
                <span className="min-w-0 truncate">{item.text}</span>
              </button>
            </li>
          ))}
          {more ? (
            <li className="min-w-0 max-w-full">
              <button type="button" className="inline-flex max-w-full items-center whitespace-nowrap" onClick={more.onClick} {...slotAttributes(stagePriorityItemStyle, { quiet: true })}>
                {more.label}
              </button>
            </li>
          ) : null}
        </ul>
      ) : (
        <span {...slotAttributes(stagePriorityNoneStyle, {})}>{empty}</span>
      )}
    </section>
  );
}
