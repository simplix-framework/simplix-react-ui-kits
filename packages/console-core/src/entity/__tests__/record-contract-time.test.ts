import { describe, expect, it } from "vitest";

import { timeOfDayText } from "../record-contract-values";

describe("timeOfDayText", () => {
  it("draws the hour and the minute as the locale writes them, without the seconds", () => {
    expect(timeOfDayText("18:00:00", "en-US")).toBe("6:00 PM");
    expect(timeOfDayText("18:00", "en-GB")).toBe("18:00");
    expect(timeOfDayText("09:05:30.250", "en-GB")).toBe("09:05");
    expect(timeOfDayText("00:30:00", "en-US")).toBe("12:30 AM");
  });

  it("draws the same hour whatever zone the reader is in", () => {
    // Midnight and the last minute of the day are the hours a zone shift would move to another day.
    expect(timeOfDayText("00:00:00", "en-GB")).toBe("00:00");
    expect(timeOfDayText("23:59:00", "en-GB")).toBe("23:59");
  });

  it("leaves a value in another shape as it came", () => {
    expect(timeOfDayText("noon", "en-US")).toBe("noon");
    expect(timeOfDayText("25:00", "en-US")).toBe("25:00");
    expect(timeOfDayText("12:75", "en-US")).toBe("12:75");
  });
});
