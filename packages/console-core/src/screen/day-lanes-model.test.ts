import { describe, expect, it } from "vitest";

import { DAY_MINUTES, dayLaneAxisSpan, dayLanePoint, dayLaneSpan, dayLaneTicks } from "./day-lanes-model";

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
