/** The minutes of one day, which a lane's axis runs across. */
export const DAY_MINUTES = 1440;

/** How much of a day the plot shows without scrolling: the whole day, half of it, or a quarter. */
export type DayLaneScale = 24 | 12 | 6;

/** How many times its own width the axis takes at a scale, so the rest of the day is scrolled to. */
export function dayLaneAxisSpan(scale: DayLaneScale): 1 | 2 | 4 {
  return scale === 24 ? 1 : scale === 12 ? 2 : 4;
}

/** One labelled gridline of the axis. */
export interface DayLaneTick {
  /** The minute of the day the line stands at. */
  readonly minute: number;
  /** Where the line stands along the axis, in percent. */
  readonly position: number;
  /** The clock at the line, as `HH:00`. */
  readonly label: string;
}

/**
 * The labelled gridlines of the axis: every second hour where the whole day is in view, every
 * hour otherwise. The start of the day carries no label, since it would sit on the axis's edge.
 *
 * @param scale how much of the day is in view
 */
export function dayLaneTicks(scale: DayLaneScale): DayLaneTick[] {
  const step = scale === 24 ? 2 : 1;
  const ticks: DayLaneTick[] = [];
  for (let hour = step; hour < 24; hour += step) ticks.push({ minute: hour * 60, position: (hour / 24) * 100, label: `${String(hour).padStart(2, "0")}:00` });
  return ticks;
}

/** Where a span of the day is drawn along the axis. */
export interface DayLaneSpan {
  /** The start, in percent of the axis. */
  readonly left: number;
  /** The length, in percent of the axis. */
  readonly width: number;
  /** The span began before the day and is cut at its start. */
  readonly clippedStart: boolean;
  /** The span runs past the day and is cut at its end. */
  readonly clippedEnd: boolean;
}

/**
 * Places a span on the axis. Minutes are counted from the start of the day shown, so a span that
 * began the day before starts below zero and one that ends the day after runs past the day's
 * minutes: both are cut at the edge and say so. A span that lies wholly outside the day, or that
 * ends before it starts, is not drawn.
 *
 * @param from the start, in minutes from the start of the day
 * @param to the end, in minutes from the start of the day
 * @returns the place of the span, or null where none of it is in the day
 */
export function dayLaneSpan(from: number, to: number): DayLaneSpan | null {
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) return null;
  if (to < 0 || from > DAY_MINUTES) return null;
  const start = Math.max(0, from);
  const end = Math.min(DAY_MINUTES, to);
  return { left: (start / DAY_MINUTES) * 100, width: ((end - start) / DAY_MINUTES) * 100, clippedStart: from < 0, clippedEnd: to > DAY_MINUTES };
}

/**
 * Where an instant of the day stands along the axis, in percent, or null where it is not in the day.
 *
 * @param minute the instant, in minutes from the start of the day
 */
export function dayLanePoint(minute: number): number | null {
  return Number.isFinite(minute) && minute >= 0 && minute <= DAY_MINUTES ? (minute / DAY_MINUTES) * 100 : null;
}

/**
 * How far the plot is scrolled so that an instant of the day stands in the middle of the axis in
 * view, the name column held aside. Never before the start, and the browser stops it at the end.
 *
 * @param box the plot's widths: all of it, what is in view, and the name column
 * @param minute the instant to bring to the middle, in minutes from the start of the day
 */
export function dayLaneScrollLeft(box: { readonly scrollWidth: number; readonly clientWidth: number; readonly nameWidth: number }, minute: number): number {
  const axis = box.scrollWidth - box.nameWidth;
  const inView = box.clientWidth - box.nameWidth;
  if (!(axis > 0) || !(inView > 0)) return 0;
  const share = Math.min(1, Math.max(0, minute / DAY_MINUTES));
  return Math.max(0, axis * share - inView / 2);
}

/** The width of the name column, and the least the axis keeps at each scale so the clock labels never run into each other. */
const NAME_TRACK = "20rem";
const AXIS_LEAST: Readonly<Record<DayLaneScale, string>> = { 24: "36rem", 12: "64rem", 6: "64rem" };

/**
 * The two tracks every row of the plot shares, the head included: the name column, and the axis as
 * the box's own width past the name column times the scale's span. They are sized against the box
 * (its container width) and not against the row, so every row is as wide as every other and the
 * gridlines stand in line.
 *
 * @param scale how much of the day is in view
 * @returns a `grid-template-columns` value
 */
export function dayLaneTracks(scale: DayLaneScale): string {
  return `${NAME_TRACK} max(${AXIS_LEAST[scale]}, calc((100cqw - ${NAME_TRACK}) * ${dayLaneAxisSpan(scale)}))`;
}
