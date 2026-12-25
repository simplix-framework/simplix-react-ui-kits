/**
 * The rule a course video player counts what was watched by and holds a move to: only playback that
 * advanced in real time counts, and a viewer who may not skip ahead moves no further than the
 * furthest point reached. Plain functions over plain values. A product that keeps the same rule
 * elsewhere (a kiosk page, its server's check) holds the two to one table of cases, so this file
 * changes only together with that copy.
 */

/** The one tolerance of counting and of a forward seek, in seconds. */
export const WATCH_TOLERANCE_SECONDS = 0.5;
/** How close to the end the watched position has to be for the video to count as finished. */
export const END_TOLERANCE_SECONDS = 1;

/** Whether a length can be counted against: a finite positive number of seconds. */
export function durationKnown(duration: number): boolean {
  return typeof duration === "number" && isFinite(duration) && duration > 0;
}

/** What the rule holds between two updates of the player. */
export interface WatchState {
  /** The furthest position reached without a break, in seconds. */
  watched: number;
  /** The position of the previous update, or null before the first one. */
  lastPosition: number | null;
  /** The time of the previous update in milliseconds, or null before the first one. */
  lastAt: number | null;
}

/** The state a player opens with, `watched` seconds already counted. */
export function startWatch(watched: number): WatchState {
  return { watched: watched > 0 ? watched : 0, lastPosition: null, lastAt: null };
}

/**
 * Judges a `timeupdate`, `ended`, `pause` or `error`: raises `watched` to the position only when
 * the position grew no faster than real time and started within tolerance of the watched position.
 */
export function advance(state: WatchState, position: number, nowMs: number): WatchState {
  if (!isFinite(position)) return state;
  let watched = state.watched;
  if (state.lastPosition !== null && state.lastAt !== null) {
    const grown = position - state.lastPosition;
    const elapsed = (nowMs - state.lastAt) / 1000;
    if (grown <= elapsed + WATCH_TOLERANCE_SECONDS && state.lastPosition <= watched + WATCH_TOLERANCE_SECONDS && position > watched) {
      watched = position;
    }
  }
  return { watched: watched, lastPosition: position, lastAt: nowMs };
}

/** After `seeked`: the previous position and time become the new ones, so a jump counts as no growth. */
export function rebase(state: WatchState, position: number, nowMs: number): WatchState {
  if (!isFinite(position)) return state;
  return { watched: state.watched, lastPosition: position, lastAt: nowMs };
}

/** Where a `seeking` to `target` has to land: the target when allowed, else the watched position. */
export function allowedSeek(state: WatchState, target: number): number {
  return target > state.watched + WATCH_TOLERANCE_SECONDS ? state.watched : target;
}

/**
 * What two divisions of seconds lose of a whole percent: a stored 33% of 20 seconds reads back as 32.999…%, and
 * was drawn as 32%.
 */
const PERCENT_LOSS = 1e-6;

/** The whole percents `part` is of `whole`, rounded down. */
function wholePercent(part: number, whole: number): number {
  return Math.floor((part / whole) * 100 + PERCENT_LOSS);
}

/** The watched share as a whole percent, 0 while the length is not a finite positive number. */
export function watchedPercent(state: WatchState, duration: number): number {
  if (!durationKnown(duration)) return 0;
  const percent = wholePercent(state.watched, duration);
  return percent < 0 ? 0 : percent > 100 ? 100 : percent;
}

/** Whether the watched position is within a second of the end. */
export function reachedEnd(state: WatchState, duration: number): boolean {
  return durationKnown(duration) && state.watched >= duration - END_TOLERANCE_SECONDS;
}

/** How far the 10-second buttons move the position, in seconds. */
export const STEP_SECONDS = 10;

/** Where a move of the position lands, and whether it was held back at the watched position. */
export interface SeekResult {
  to: number;
  blocked: boolean;
}

/**
 * Where a seek to `want` lands. A viewer who may not skip ahead (`free` false) reaches the
 * watched position at the furthest ({@link allowedSeek}), and a target before the start lands at 0;
 * a free viewer (a completed course watched again) lands anywhere inside the video.
 */
export function seekTarget(watch: WatchState, want: number, duration: number, free: boolean): SeekResult {
  const floored = want < 0 ? 0 : want;
  const capped = durationKnown(duration) && floored > duration ? duration : floored;
  if (free) return { to: capped, blocked: false };
  const to = allowedSeek(watch, capped);
  return { to, blocked: to !== capped };
}

/** Where the 10-second buttons land from `position`: `deltaSeconds` is +10 or -10. */
export function stepTarget(watch: WatchState, position: number, deltaSeconds: number, duration: number, free: boolean): SeekResult {
  return seekTarget(watch, position + deltaSeconds, duration, free);
}

/** What the gauge draws: the watched share, the position's share and the number at its end. */
export interface Gauge {
  seenPercent: number;
  positionPercent: number;
  /** The watched share as `31%`; null for a viewer who is not tracked or while the length is unknown. */
  label: string | null;
}

/** The gauge values for the current position; every percent is 0 while the length is unknown. */
export function gaugeOf(watch: WatchState, position: number, duration: number, free: boolean): Gauge {
  if (!durationKnown(duration)) return { seenPercent: 0, positionPercent: 0, label: null };
  const seenPercent = watchedPercent(watch, duration);
  const share = wholePercent(position, duration);
  const positionPercent = share < 0 ? 0 : share > 100 ? 100 : share;
  return { seenPercent, positionPercent, label: free ? null : `${seenPercent}%` };
}

/** A position as clock text: `0:38`, and `1:02:03` from one hour on. */
export function clockText(seconds: number): string {
  const whole = isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
