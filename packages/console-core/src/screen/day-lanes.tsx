import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Popover, PopoverAnchor, PopoverContent, StatusBadge, type StatusTone } from "@simplix-react/ui";
import { partAttributes } from "@simplix-react/ui/design";

import { type MarkTone, markColor } from "../dashboard/chart-tip";
import { dayLanePoint, dayLaneScrollLeft, dayLaneSpan, dayLaneTicks, dayLaneTracks, type DayLaneScale } from "./day-lanes-model";
import {
  dayLaneAxisStyle,
  dayLaneBarStyle,
  dayLaneClipStyle,
  dayLaneFrameStyle,
  dayLaneLeadStyle,
  dayLaneLineStyle,
  dayLaneLinesStyle,
  dayLaneNameStyle,
  dayLaneNowLabelStyle,
  dayLaneNowStyle,
  dayLaneRowStyle,
  dayLaneTickLabelStyle,
  dayLaneTickStyle,
  dayLaneWhoStyle,
  dayLanesEmptyStyle,
  dayLanesStyle,
} from "./day-lanes.style";

/** A stretch of the day in a lane. Minutes are counted from the start of the day shown, and may lie outside it. */
export interface DayLaneBar {
  readonly key: string;
  readonly from: number;
  readonly to: number;
  readonly tone: MarkTone;
  /** `soft` for the part before the planned start, `dashed` for something still open. */
  readonly look?: "solid" | "soft" | "dashed";
}

/** One lane: a person, a room, a machine, with what was planned for it in the day and what happened. */
export interface DayLane {
  readonly key: string;
  /** Who or what the lane is. */
  readonly name: string;
  /** Where the lane stands, as a pill before its name; `lead` is a small word over it. */
  readonly mark?: { readonly label: string; readonly tone: StatusTone; readonly lead?: string };
  /** Marks beside the name that ask for attention. */
  readonly badges?: readonly { readonly label: string; readonly tone: StatusTone }[];
  /** The planned window as the reader reads it, at the end of the first line (「09:30-11:30」). */
  readonly time?: string;
  /** What the lane is for, on the second line. */
  readonly sub?: string;
  /** What happened, at the end of the second line (「09:24 입실」). */
  readonly actual?: string;
  /** The planned window on the axis. A dashed frame is outlined in `tone`. */
  readonly frame?: { readonly from: number; readonly to: number; readonly look?: "plain" | "dashed"; readonly tone?: MarkTone };
  readonly bars: readonly DayLaneBar[];
  /** What a screen reader hears for the name cell. */
  readonly accessibleName: string;
}

/** Props for {@link DayLanes}. */
export interface DayLanesProps {
  /** What the plot shows, for a screen reader. */
  readonly label: string;
  readonly lanes: readonly DayLane[];
  /** How much of the day is in view; the rest is scrolled to. */
  readonly scale: DayLaneScale;
  /** The heads of the name column: what a lane is and what its time means. */
  readonly heads: { readonly name: string; readonly time: string };
  /** The present moment, where the day shown is today: its minute of the day and its clock. */
  readonly now?: { readonly minute: number; readonly label: string };
  /**
   * The instant the plot opens on, brought to the middle of the axis: the present moment, or the
   * first thing planned. It is brought there again when `key` changes (another day) and when the
   * scale does, and never while the reader is just scrolling.
   */
  readonly focus?: { readonly minute: number; readonly key: string };
  /** The lane whose record is open beside the plot. */
  readonly selectedKey?: string | null;
  /** Opens a lane's record: its name cell was pressed. */
  readonly onOpen?: (key: string) => void;
  /** The lane whose bar is being looked at, and what is said of it under its name cell. */
  readonly peekKey?: string | null;
  readonly peek?: ReactNode;
  /** A lane's axis was pressed, or the look at it was put away (`null`). */
  readonly onPeek?: (key: string | null) => void;
  /** Drawn in place of the lanes where there are none. */
  readonly empty?: ReactNode;
}

function Clip({ end }: { readonly end: "start" | "end" }) {
  return <span aria-hidden {...partAttributes(dayLaneClipStyle, { end })} />;
}

/**
 * A day read lane by lane: each row is one person or thing, its planned window a frame on a shared
 * time axis and what happened a bar over it, so who is early, late, present or gone is read down
 * one line of the present moment. The name column and the clock head stay in view while the day
 * scrolls; a narrower scale widens the axis rather than shrinking the day. A frame or a bar that
 * the day cuts is marked at the cut end.
 */
export function DayLanes({ label, lanes, scale, heads, now, focus, selectedKey, onOpen, peekKey, peek, onPeek, empty }: DayLanesProps) {
  const box = useRef<HTMLDivElement>(null);
  const nameHead = useRef<HTMLDivElement>(null);
  const focusKey = focus?.key;
  const focusMinute = useRef(focus?.minute);
  focusMinute.current = focus?.minute;
  const drawn = lanes.length > 0;
  useLayoutEffect(() => {
    const plot = box.current;
    if (!plot || focusMinute.current === undefined || !drawn) return;
    plot.scrollLeft = dayLaneScrollLeft({ scrollWidth: plot.scrollWidth, clientWidth: plot.clientWidth, nameWidth: nameHead.current?.offsetWidth ?? 0 }, focusMinute.current);
  }, [focusKey, scale, drawn]);
  const ticks = dayLaneTicks(scale);
  // Every row, the head included, takes the same two tracks, sized against the box.
  const tracks: CSSProperties = { gridTemplateColumns: dayLaneTracks(scale) };
  const nowAt = now ? dayLanePoint(now.minute) : null;
  const grid = (
    <>
      {ticks.map((tick) => (
        <span key={tick.minute} aria-hidden style={{ left: `${tick.position}%` }} {...partAttributes(dayLaneTickStyle, {})} />
      ))}
      {nowAt !== null ? <span aria-hidden style={{ left: `${nowAt}%` }} {...partAttributes(dayLaneNowStyle, {})} /> : null}
    </>
  );
  return (
    <div ref={box} role="table" aria-label={label} data-scroll-place={focusKey === undefined ? "day-lanes" : `day-lanes:${focusKey}`} className="flex flex-col" {...partAttributes(dayLanesStyle, {})}>
      <div role="row" style={tracks} {...partAttributes(dayLaneRowStyle, { head: "true" })}>
        <div ref={nameHead} role="columnheader" {...partAttributes(dayLaneNameStyle, {})}>
          <span>{heads.name}</span>
          <span>{heads.time}</span>
        </div>
        <div role="columnheader" {...partAttributes(dayLaneAxisStyle, {})}>
          {ticks.map((tick) => (
            <span key={tick.minute} style={{ left: `${tick.position}%` }} {...partAttributes(dayLaneTickLabelStyle, {})}>
              {tick.label}
            </span>
          ))}
          {nowAt !== null && now ? (
            <span style={{ left: `${nowAt}%` }} {...partAttributes(dayLaneNowLabelStyle, {})}>
              {now.label}
            </span>
          ) : null}
        </div>
      </div>
      {lanes.length === 0 && empty ? <div {...partAttributes(dayLanesEmptyStyle, {})}>{empty}</div> : null}
      {lanes.map((lane) => {
        const selected = lane.key === selectedKey;
        const frame = lane.frame ? dayLaneSpan(lane.frame.from, lane.frame.to) : null;
        const frameTone = lane.frame?.look === "dashed" ? markColor(lane.frame.tone ?? "neutral") : undefined;
        const peeking = lane.key === peekKey;
        return (
          <div role="row" key={lane.key} data-lane={lane.key} data-focus-key={`day-lanes/${lane.key}`} style={tracks} {...partAttributes(dayLaneRowStyle, { selected: selected ? "true" : "false" })}>
            <Popover open={peeking && peek !== undefined} onOpenChange={(open) => (open ? undefined : onPeek?.(null))}>
              <PopoverAnchor asChild>
                <button type="button" role="cell" aria-label={lane.accessibleName} aria-current={selected ? "true" : undefined} onClick={() => onOpen?.(lane.key)} {...partAttributes(dayLaneNameStyle, { pressable: "true", selected: selected ? "true" : "false" })}>
                  {lane.mark ? (
                    <span className="flex shrink-0 flex-col items-start">
                      {lane.mark.lead ? <span {...partAttributes(dayLaneLeadStyle, {})}>{lane.mark.lead}</span> : null}
                      <StatusBadge tone={lane.mark.tone} label={lane.mark.label} />
                    </span>
                  ) : null}
                  <span {...partAttributes(dayLaneLinesStyle, {})}>
                    <span {...partAttributes(dayLaneLineStyle, {})}>
                      <span {...partAttributes(dayLaneWhoStyle, {})}>
                        <span className="truncate">{lane.name}</span>
                        {(lane.badges ?? []).map((badge) => (
                          <StatusBadge key={badge.label} tone={badge.tone} label={badge.label} />
                        ))}
                      </span>
                      {lane.time ? <span className="shrink-0 tabular-nums">{lane.time}</span> : null}
                    </span>
                    <span {...partAttributes(dayLaneLineStyle, { quiet: "true" })}>
                      <span className="truncate">{lane.sub}</span>
                      {lane.actual ? <span className="shrink-0 tabular-nums">{lane.actual}</span> : null}
                    </span>
                  </span>
                </button>
              </PopoverAnchor>
              {peeking && peek !== undefined ? (
                <PopoverContent align="start" onOpenAutoFocus={(event) => event.preventDefault()}>
                  {peek}
                </PopoverContent>
              ) : null}
            </Popover>
            <button type="button" role="cell" aria-label={lane.accessibleName} aria-expanded={peeking} onClick={() => onPeek?.(peeking ? null : lane.key)} {...partAttributes(dayLaneAxisStyle, { pressable: "true" })}>
              {grid}
              {frame ? (
                <span aria-hidden style={{ left: `${frame.left}%`, width: `${frame.width}%`, ...(frameTone ? { borderColor: frameTone } : {}) }} {...partAttributes(dayLaneFrameStyle, { look: lane.frame?.look ?? "plain" })}>
                  {frame.clippedStart ? <Clip end="start" /> : null}
                  {frame.clippedEnd ? <Clip end="end" /> : null}
                </span>
              ) : null}
              {lane.bars.map((bar) => {
                const span = dayLaneSpan(bar.from, bar.to);
                if (!span) return null;
                const colour = markColor(bar.tone);
                return (
                  <span key={bar.key} aria-hidden data-bar={bar.key} style={{ left: `${span.left}%`, width: `${span.width}%`, backgroundColor: colour, borderColor: colour }} {...partAttributes(dayLaneBarStyle, { look: bar.look ?? "solid" })}>
                    {span.clippedStart ? <Clip end="start" /> : null}
                    {span.clippedEnd ? <Clip end="end" /> : null}
                  </span>
                );
              })}
            </button>
          </div>
        );
      })}
    </div>
  );
}
