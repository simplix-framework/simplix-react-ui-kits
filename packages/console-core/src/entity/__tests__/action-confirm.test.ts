import { describe, expect, it } from "vitest";

import { confirmDestructive, confirmSentence, refusalNotice, refusalSentence } from "../action-confirm";

interface Grant {
  readonly revoked: boolean;
}

describe("confirmSentence", () => {
  it("returns a fixed sentence whether or not a record is held", () => {
    expect(confirmSentence("Revoke", { revoked: false })).toBe("Revoke");
    expect(confirmSentence("Revoke", null)).toBe("Revoke");
  });

  it("writes a sentence from the record held, so one confirmation words both directions", () => {
    const label = (grant: Grant) => (grant.revoked ? "Reinstate" : "Revoke");
    expect(confirmSentence(label, { revoked: true })).toBe("Reinstate");
    expect(confirmSentence(label, { revoked: false })).toBe("Revoke");
  });

  it("draws nothing while no record is held, so a function is never handed null", () => {
    expect(confirmSentence(() => "never", null)).toBe("");
  });
});

describe("confirmDestructive", () => {
  it("keeps the boolean form: absent is plain, true is danger", () => {
    expect(confirmDestructive(undefined, null)).toBe(false);
    expect(confirmDestructive(true, null)).toBe(true);
    expect(confirmDestructive(false, { revoked: false })).toBe(false);
  });

  it("decides from the record held, and is plain while none is held", () => {
    const danger = (grant: Grant) => !grant.revoked;
    expect(confirmDestructive(danger, { revoked: false })).toBe(true);
    expect(confirmDestructive(danger, { revoked: true })).toBe(false);
    expect(confirmDestructive(danger, null)).toBe(false);
  });
});

describe("refusalNotice", () => {
  it("says that the server refused, then the server's own sentence, and leaves the question out", () => {
    expect(refusalNotice("The voice is in use", "The server did not accept this.")).toBe("The server did not accept this. The voice is in use");
  });

  it("sets no blank between two sentences that end in a full-width mark", () => {
    expect(refusalNotice("この音声は使用中です。", "サーバーが受け付けませんでした。")).toBe("サーバーが受け付けませんでした。この音声は使用中です。");
  });

  it("leaves out a part that is empty", () => {
    expect(refusalNotice("", "The server did not accept this.")).toBe("The server did not accept this.");
    expect(refusalNotice("The voice is in use", "")).toBe("The voice is in use");
  });
});

const t = (key: string) => key;

describe("refusalSentence", () => {
  it("words a server that was not reached or broke itself, never in the browser's English", () => {
    expect(refusalSentence(new TypeError("Failed to fetch"), t)).toBe("failure.unreachable");
    expect(refusalSentence({ status: 502, message: "Bad gateway" }, t)).toBe("failure.unreachable");
    expect(refusalSentence({ status: 500, message: "An internal server error occurred", type: "ERROR" }, t)).toBe("failure.broken");
  });

  it("says nothing for an answer that states no reason", () => {
    expect(refusalSentence(Object.assign(new Error("HTTP 409"), { status: 409 }), t)).toBe("");
  });

  it("reads the server's own message from a rejection", () => {
    expect(refusalSentence(new Error("The voice is in use"), t)).toBe("The voice is in use");
  });

  it("joins the messages of the fields the server named, when it named any, in place of its general sentence", () => {
    const named = { data: { message: "Validation failed", errorDetail: [{ field: "reason", message: "Give a reason." }, { field: "until", message: "Pick a later day." }] } };
    expect(refusalSentence(named, t)).toBe("Give a reason. Pick a later day.");
    const japanese = { data: { message: "Validation failed", errorDetail: [{ field: "reason", message: "理由を入力してください。" }, { field: "until", message: "後の日付を選択してください。" }] } };
    expect(refusalSentence(japanese, t)).toBe("理由を入力してください。後の日付を選択してください。");
  });
});
