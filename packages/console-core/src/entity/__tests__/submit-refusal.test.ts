import { describe, expect, it } from "vitest";

import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import type { SubmitRefusal } from "../record-form";
import { failureKind, failureSentence, standingRefusal } from "../submit-refusal";

const t = (key: string) => key;

describe("the reason a command failed", () => {
  it("tells a server not reached and one that broke from a refusal", () => {
    expect(failureKind(new TypeError("Load failed"))).toBe("unreachable");
    expect(failureKind(new DOMException("signal timed out", "TimeoutError"))).toBe("unreachable");
    expect(failureKind({ status: 503 })).toBe("unreachable");
    expect(failureKind({ status: 500, message: "An internal server error occurred" })).toBe("broken");
    expect(failureKind({ status: 409, message: "Taken" })).toBeUndefined();
    expect(failureKind(new Error("Pick a card first"))).toBeUndefined();
  });

  it("keeps the words of the server and of the screen, and never says a bare status", () => {
    expect(failureSentence({ status: 409, message: "Taken" }, t)).toBe("Taken");
    expect(failureSentence(new Error("Pick a card first"), t)).toBe("Pick a card first");
    expect(failureSentence(Object.assign(new Error("HTTP 409"), { status: 409 }), t)).toBeUndefined();
    expect(failureSentence(undefined, t)).toBeUndefined();
  });

  it("says of a command without an answer that it may have gone through, and of a new record to look first", () => {
    const unanswered = (method: string) => Object.assign(new TypeError("Failed to fetch"), { path: "/items", method, timedOut: true });
    expect(failureKind(unanswered("POST"))).toBe("unreachable");
    expect(failureSentence(unanswered("POST"), t)).toBe("failure.unansweredSend");
    for (const method of ["PUT", "PATCH", "DELETE"]) expect(failureSentence(unanswered(method), t)).toBe("failure.unansweredChange");
    expect(failureSentence(unanswered("GET"), t)).toBe("failure.unreachable");
    expect(failureSentence(new TypeError("Failed to fetch"), t)).toBe("failure.unreachable");
  });

  it("says of a command the ended session refused to sign in again, never the auth stack's own words", () => {
    const ended = Object.assign(new Error("All refresh attempts failed"), { code: "REFRESH_FAILED" });
    expect(failureSentence(ended, t)).toBe("failure.signedOut");
    // It was refused and nothing was stored, so nothing is left to look up.
    expect(failureKind(ended)).toBeUndefined();
  });

  it("is written in every language the kit ships", () => {
    for (const catalog of [ko, en, ja]) for (const kind of ["unreachable", "unansweredChange", "unansweredSend", "broken", "signedOut"] as const) expect(catalog.failure[kind]).toBeTruthy();
  });
});

describe("standingRefusal", () => {
  const over = (paths: Record<string, string>, keys: Record<string, string> = {}): SubmitRefusal => ({ source: "server", fields: Object.fromEntries(Object.entries(paths).map(([path, said]) => [keys[path] ?? path, said])), labels: {}, paths, keys });

  it("answers the same refusal while nothing it named has changed", () => {
    const refusal = over({ name: "Taken" });
    expect(standingRefusal(refusal, { name: "A", note: "" }, { name: "A", note: "typed" })).toBe(refusal);
  });

  it("goes with the last field it named, and comes back with the refused value", () => {
    const refusal = over({ name: "Taken" });
    expect(standingRefusal(refusal, { name: "A" }, { name: "B" })).toBeUndefined();
    expect(standingRefusal(refusal, { name: "A" }, { name: "A" })).toBe(refusal);
  });

  it("follows one cell of a list, and the whole list where the path leads to no cell", () => {
    const refusal = over({ "cards[1].label": "Twice" }, { "cards[1].label": "cards" });
    const sent = { cards: [{ label: "1" }, { label: "1" }] };
    expect(standingRefusal(refusal, sent, { cards: [{ label: "2" }, { label: "1" }] })).toBe(refusal);
    expect(standingRefusal(refusal, sent, { cards: [{ label: "1" }, { label: "2" }] })).toBeUndefined();
    expect(standingRefusal(refusal, sent, { cards: [{ label: "1" }] })).toBeUndefined();
    const undrawn = over({ "cards[0].badge": "Taken" }, { "cards[0].badge": "cards" });
    expect(standingRefusal(undrawn, sent, { cards: [{ label: "1" }, { label: "3" }] })).toBeUndefined();
  });

  it("follows the unit of an amount, and a file by which file it is", () => {
    expect(standingRefusal(over({ unit: "Not here" }, { unit: "amount" }), { amount: 1, unit: "h" }, { amount: 1, unit: "m" })).toBeUndefined();
    const [one, other] = [new Blob(["a"]), new Blob(["b"])];
    expect(standingRefusal(over({ file: "Unreadable" }), { file: one }, { file: other })).toBeUndefined();
  });

  it("keeps a refusal of the whole form, and the fields that are left", () => {
    const whole: SubmitRefusal = { source: "server", message: "Closed", fields: {}, labels: {}, paths: {}, keys: {} };
    expect(standingRefusal(whole, { name: "A" }, { name: "B" })).toBe(whole);
    const two = over({ name: "Taken", code: "Too long" });
    expect(standingRefusal(two, { name: "A", code: "1" }, { name: "B", code: "1" })?.fields).toEqual({ code: "Too long" });
  });
});
