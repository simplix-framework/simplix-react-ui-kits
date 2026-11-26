import { describe, expect, it } from "vitest";

import { heldFileId, ownFiles, sameFiles } from "./record-form-file";

const a = { attachmentId: "a", originalName: "a.pdf" };
const b = { attachmentId: "b", originalName: "b.pdf" };

describe("ownFiles", () => {
  it("is the stored file alone where the field names one", () => {
    expect(ownFiles([a, b], "b", false)).toEqual([b]);
    expect(ownFiles([a, b], "b", true)).toEqual([b]);
  });

  it("is every file of a group that is the field's alone", () => {
    expect(ownFiles([a, b], "", false)).toEqual([a, b]);
  });

  it("is none of a shared group while the field stores nothing", () => {
    expect(ownFiles([a, b], "", true)).toEqual([]);
  });

  it("is nothing where the stored file is not listed", () => {
    expect(ownFiles([a], "gone", false)).toEqual([]);
  });
});

describe("heldFileId", () => {
  it("is the last file added, and empty for none", () => {
    expect(heldFileId([a, b])).toBe("b");
    expect(heldFileId([])).toBe("");
  });
});

describe("sameFiles", () => {
  it("compares by file and by order", () => {
    expect(sameFiles([a, b], [a, b])).toBe(true);
    expect(sameFiles([a, b], [b, a])).toBe(false);
    expect(sameFiles([a], [a, b])).toBe(false);
  });
});
