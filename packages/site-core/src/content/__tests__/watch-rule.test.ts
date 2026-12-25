import { describe, expect, it } from "vitest";

import { advance, allowedSeek, clockText, gaugeOf, rebase, reachedEnd, seekTarget, startWatch, stepTarget, watchedPercent } from "../watch-rule";

// The same cases as the visitor runtime's rule, which a product holds the two to with a table of its own.
describe("watched progress", () => {
  it("normalPlayAdvances", () => {
    let s = startWatch(0);
    s = advance(s, 0, 0);
    s = advance(s, 0.25, 250);
    s = advance(s, 1.0, 1000);
    expect(s.watched).toBe(1);
  });

  it("sparseUpdatesStillCount", () => {
    let s = advance(startWatch(0), 0, 0);
    s = advance(s, 10, 10_000);
    s = advance(s, 20, 20_000);
    expect(s.watched).toBe(20);
  });

  it("smallForwardSeekKeepsCounting", () => {
    let s = advance(startWatch(0), 0, 0);
    s = advance(s, 5, 5000);
    s = rebase(s, 5.4, 5100);
    s = advance(s, 6.4, 6100);
    expect(s.watched).toBeCloseTo(6.4);
  });

  it("forwardSeekSnapsBack", () => {
    const s = startWatch(30);
    expect(allowedSeek(s, 90)).toBe(30);
    expect(allowedSeek(s, 30.4)).toBe(30.4);
    expect(allowedSeek(s, 10)).toBe(10);
  });

  it("backwardSeekThenReplayDoesNotJump", () => {
    let s = advance(startWatch(0), 0, 0);
    s = advance(s, 60, 60_000);
    s = rebase(s, 10, 61_000);
    s = advance(s, 11, 62_000);
    expect(s.watched).toBe(60);
    s = advance(s, 12, 63_000);
    expect(s.watched).toBe(60);
  });

  it("endedAfterSparseUpdatesReachesEnd", () => {
    let s = advance(startWatch(0), 0, 0);
    s = advance(s, 96, 96_000);
    expect(reachedEnd(s, 100)).toBe(false);
    s = advance(s, 100, 100_000);
    expect(reachedEnd(s, 100)).toBe(true);
  });

  it("jumpToEndDoesNotReachEnd", () => {
    let s = advance(startWatch(0), 0, 0);
    s = advance(s, 5, 5000);
    s = rebase(s, 100, 5100);
    s = advance(s, 100, 5200);
    expect(s.watched).toBe(5);
    expect(reachedEnd(s, 100)).toBe(false);
  });

  it("infiniteDurationIsZero", () => {
    const s = startWatch(30);
    expect(watchedPercent(s, Infinity)).toBe(0);
    expect(watchedPercent(s, NaN)).toBe(0);
    expect(watchedPercent(s, 0)).toBe(0);
    expect(reachedEnd(s, Infinity)).toBe(false);
    expect(watchedPercent(s, 100)).toBe(30);
  });

  it("ignoresNonFinitePosition", () => {
    let s = advance(startWatch(0), 0, 0);
    s = advance(s, Number.NaN, 500);
    s = rebase(s, Infinity, 600);
    s = advance(s, 1, 1000);
    expect(s.watched).toBe(1);
  });
});

const watch = (watched: number) => startWatch(watched);

describe("seekTarget", () => {
  it("seekPastWatchedIsBlocked: lands at the watched position", () => {
    expect(seekTarget(watch(100), 150, 600, false)).toEqual({ to: 100, blocked: true });
  });
  it("seekWithinWatchedIsAllowed", () => {
    expect(seekTarget(watch(100), 40, 600, false)).toEqual({ to: 40, blocked: false });
    expect(seekTarget(watch(100), 100.4, 600, false)).toEqual({ to: 100.4, blocked: false });
  });
  it("lands a target before the start at 0", () => {
    expect(seekTarget(watch(100), -5, 600, false)).toEqual({ to: 0, blocked: false });
    expect(seekTarget(watch(100), -5, 600, true)).toEqual({ to: 0, blocked: false });
  });
  it("freeSeekIsNeverBlocked", () => {
    expect(seekTarget(watch(100), 500, 600, true)).toEqual({ to: 500, blocked: false });
  });
  it("keeps a target inside the video when the length is known", () => {
    expect(seekTarget(watch(590), 900, 600, true)).toEqual({ to: 600, blocked: false });
  });
});

describe("stepTarget", () => {
  it("steps back 10 seconds, never before 0", () => {
    expect(stepTarget(watch(100), 50, -10, 600, false)).toEqual({ to: 40, blocked: false });
    expect(stepTarget(watch(100), 4, -10, 600, false)).toEqual({ to: 0, blocked: false });
  });
  it("steps forward 10 seconds only within the watched part", () => {
    expect(stepTarget(watch(100), 80, 10, 600, false)).toEqual({ to: 90, blocked: false });
    expect(stepTarget(watch(100), 95, 10, 600, false)).toEqual({ to: 100, blocked: true });
    expect(stepTarget(watch(100), 95, 10, 600, true)).toEqual({ to: 105, blocked: false });
  });
});

describe("a stored share read back", () => {
  it("is the share that was stored, whatever the length of the video", () => {
    for (const length of [20, 20.021, 90.023, 600, 3599.96]) {
      for (let percent = 0; percent <= 100; percent += 1) expect(watchedPercent(startWatch((percent * length) / 100), length)).toBe(percent);
    }
  });

  it("is not raised by what was not watched", () => {
    expect(watchedPercent(startWatch(6.599), 20)).toBe(32);
  });
});

describe("gaugeOf", () => {
  it("gives the watched share, the position's share and the label", () => {
    expect(gaugeOf(watch(186), 60, 600, false)).toEqual({ seenPercent: 31, positionPercent: 10, label: "31%" });
  });
  it("labelFloorsPercent", () => {
    expect(gaugeOf(watch(199), 0, 600, false).label).toBe("33%");
    expect(gaugeOf(watch(599), 0, 600, false).label).toBe("99%");
  });
  it("has no label for a free viewer", () => {
    expect(gaugeOf(watch(300), 100, 600, true).label).toBeNull();
    expect(gaugeOf(watch(300), 100, 600, true).seenPercent).toBe(50);
  });
  it("unknownDurationHasNoLabel", () => {
    for (const duration of [0, NaN, Infinity, -1]) {
      expect(gaugeOf(watch(300), 100, duration, false)).toEqual({ seenPercent: 0, positionPercent: 0, label: null });
    }
  });
  it("keeps the position's share between 0 and 100", () => {
    expect(gaugeOf(watch(0), 700, 600, false).positionPercent).toBe(100);
    expect(gaugeOf(watch(0), -3, 600, false).positionPercent).toBe(0);
  });
});

describe("clockText", () => {
  it("writes minutes and seconds, and hours from one hour on", () => {
    expect(clockText(0)).toBe("0:00");
    expect(clockText(38)).toBe("0:38");
    expect(clockText(38.9)).toBe("0:38");
    expect(clockText(600)).toBe("10:00");
    expect(clockText(3723)).toBe("1:02:03");
  });
  it("writes 0:00 for a position that is not a number", () => {
    expect(clockText(NaN)).toBe("0:00");
    expect(clockText(-4)).toBe("0:00");
  });
});
