import { describe, expect, it } from "vitest";

import { fileTypeNames, heldAfterDelete, offersUpload, sealedFieldError, sealedHeldId, sealedViewableId } from "../record-form-file";

const older = { attachmentId: "a-old", createdAt: "2026-09-01T00:00:00Z" };
const newer = { attachmentId: "a-new", createdAt: "2026-09-20T00:00:00Z" };

describe("fileTypeNames", () => {
  it("names the common media types by their file ending, and another by its subtype", () => {
    expect(fileTypeNames(["image/png", "image/jpeg", "application/pdf"])).toEqual(["PNG", "JPG", "PDF"]);
    expect(fileTypeNames(["image/webp"])).toEqual(["WEBP"]);
  });
});

describe("sealedHeldId", () => {
  it("keeps the id the record holds while the group still has that file", () => {
    expect(sealedHeldId("a-old", [newer, older])).toBe("a-old");
  });

  it("takes the newest file where the record names a file the group no longer has, or none", () => {
    expect(sealedHeldId("a-gone", [older, newer])).toBe("a-new");
    expect(sealedHeldId("", [older, newer])).toBe("a-new");
  });

  it("holds nothing over an empty group", () => {
    expect(sealedHeldId("a-gone", [])).toBe("");
  });
});

describe("sealedViewableId", () => {
  it("offers the original of the file the saved record named when the form opened", () => {
    expect(sealedViewableId("a-old", [older, newer], true)).toBe("a-old");
  });

  it("offers nothing for a file the field filled in itself, a file that is gone, or an unsaved record", () => {
    expect(sealedViewableId("", [older], true)).toBeNull();
    expect(sealedViewableId("a-gone", [older], true)).toBeNull();
    expect(sealedViewableId("a-old", [older], false)).toBeNull();
  });
});

describe("heldAfterDelete", () => {
  it("moves to the newest file left when the held file is deleted, and to none after the last", () => {
    expect(heldAfterDelete("a-new", "a-new", [older])).toBe("a-old");
    expect(heldAfterDelete("a-new", "a-new", [])).toBe("");
  });

  it("keeps the held file when another one is deleted", () => {
    expect(heldAfterDelete("a-new", "a-old", [newer])).toBe("a-new");
  });
});

describe("offersUpload", () => {
  it("offers no upload before the group is read or after the read failed", () => {
    expect(offersUpload("loading", 0)).toBe(false);
    expect(offersUpload("failed", 0)).toBe(false);
  });

  it("offers one while the field draws no file", () => {
    expect(offersUpload("ready", 0)).toBe(true);
    expect(offersUpload("ready", 1)).toBe(false);
  });
});

describe("sealedFieldError", () => {
  it("says the field's own word before what the server refused", () => {
    expect(sealedFieldError("pick refused", "server refused", false)).toBe("pick refused");
    expect(sealedFieldError("", "server refused", false)).toBe("server refused");
  });

  it("keeps a failed read beside what the server refused", () => {
    expect(sealedFieldError("The files could not be read.", "Refused.", true)).toBe("The files could not be read. Refused.");
    expect(sealedFieldError("ファイルを読み込めませんでした。", "受け付けられませんでした。", true)).toBe("ファイルを読み込めませんでした。受け付けられませんでした。");
  });

  it("draws no line with nothing to say", () => {
    expect(sealedFieldError("", undefined, false)).toBeUndefined();
  });
});
