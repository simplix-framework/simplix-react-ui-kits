import { describe, expect, it } from "vitest";

import { DAY_MINUTES, dayLaneAxisSpan, dayLanePoint, dayLaneScrollLeft, dayLaneSpan, dayLaneTicks, dayLaneTracks } from "../day-lanes-model";

describe("dayLaneAxisSpan", () => {
  it("doubles the axis each time the view halves", () => {
    expect([24, 12, 6].map((scale) => dayLaneAxisSpan(scale as 24 | 12 | 6))).toEqual([1, 2, 4]);
  });
});

describe("dayLaneTicks", () => {
  it("labels every second hour of a whole day and never the day's start", () => {
    const ticks = dayLaneTicks(24);
    expect(ticks[0]).toEqual({ minute: 120, position: (2 / 24) * 100, label: "02:00" });
    expect(ticks).toHaveLength(11);
    expect(ticks.at(-1)?.label).toBe("22:00");
  });

  it("labels every hour once the view is narrower than the day", () => {
    expect(dayLaneTicks(12).map((tick) => tick.label).slice(0, 3)).toEqual(["01:00", "02:00", "03:00"]);
    expect(dayLaneTicks(6)).toHaveLength(23);
  });
});

describe("dayLaneSpan", () => {
  it("places a span inside the day by its share of the day's minutes", () => {
    expect(dayLaneSpan(360, 720)).toEqual({ left: 25, width: 25, clippedStart: false, clippedEnd: false });
  });

  it("cuts a span that began the day before or runs past the day, and says which end", () => {
    expect(dayLaneSpan(-120, 360)).toEqual({ left: 0, width: 25, clippedStart: true, clippedEnd: false });
    expect(dayLaneSpan(1080, DAY_MINUTES + 300)).toEqual({ left: 75, width: 25, clippedStart: false, clippedEnd: true });
  });

  it("keeps an instant with no length as a span of none", () => {
    expect(dayLaneSpan(600, 600)).toEqual({ left: (600 / DAY_MINUTES) * 100, width: 0, clippedStart: false, clippedEnd: false });
  });

  it("draws nothing for a span outside the day, out of order, or not a number", () => {
    expect(dayLaneSpan(-300, -60)).toBeNull();
    expect(dayLaneSpan(DAY_MINUTES + 1, DAY_MINUTES + 60)).toBeNull();
    expect(dayLaneSpan(700, 600)).toBeNull();
    expect(dayLaneSpan(Number.NaN, 600)).toBeNull();
  });
});

describe("dayLanePoint", () => {
  it("places an instant of the day and nothing outside it", () => {
    expect(dayLanePoint(720)).toBe(50);
    expect(dayLanePoint(-1)).toBeNull();
    expect(dayLanePoint(DAY_MINUTES + 1)).toBeNull();
  });
});

describe("dayLaneScrollLeft", () => {
  const box = { scrollWidth: 2320, clientWidth: 1320, nameWidth: 320 };

  it("brings an instant to the middle of the axis in view", () => {
    // The axis is 2000 wide and 1000 of it is in view: noon stands at 1000, so 500 is scrolled away.
    expect(dayLaneScrollLeft(box, 720)).toBe(500);
  });

  it("never scrolls before the start of the day", () => {
    expect(dayLaneScrollLeft(box, 60)).toBe(0);
    expect(dayLaneScrollLeft(box, -300)).toBe(0);
  });

  it("scrolls nothing where the whole day is in view or the plot has no width yet", () => {
    expect(dayLaneScrollLeft({ scrollWidth: 1320, clientWidth: 1320, nameWidth: 320 }, 720)).toBe(0);
    expect(dayLaneScrollLeft({ scrollWidth: 0, clientWidth: 0, nameWidth: 0 }, 720)).toBe(0);
  });
});

describe("dayLaneTracks", () => {
  it("widens the axis as the view narrows rather than shrinking the day", () => {
    expect(dayLaneTracks(24)).toBe("20rem max(36rem, calc((100cqw - 20rem) * 1))");
    expect(dayLaneTracks(12)).toBe("20rem max(64rem, calc((100cqw - 20rem) * 2))");
    expect(dayLaneTracks(6)).toBe("20rem max(64rem, calc((100cqw - 20rem) * 4))");
  });
});
