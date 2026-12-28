import { describe, expect, it } from "vitest";

import { imageFileRefusal, heldFileId, ownFiles, pictureByNameAlone, sameFiles, fileMark, refusedOf } from "../record-form-file";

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

describe("imageFileRefusal", () => {
  const rule = { maxFileSize: 1000, mimeTypes: ["image/png", "image/jpeg"] };

  it("takes a picture of a type and a size the field takes", () => {
    expect(imageFileRefusal({ size: 1000, type: "image/png" }, rule)).toBeUndefined();
  });

  it("refuses a file of another type before its size is looked at", () => {
    expect(imageFileRefusal({ size: 10, type: "application/pdf" }, rule)).toBe("wrongType");
    expect(imageFileRefusal({ size: 5000, type: "application/pdf" }, rule)).toBe("wrongType");
  });

  it("refuses a picture larger than the field takes", () => {
    expect(imageFileRefusal({ size: 1001, type: "image/jpeg" }, rule)).toBe("tooLarge");
  });

  it("is told with the name of the file it is about, since another one's failed row may stand over it", () =>
    expect(refusedOf({ name: "photo-large.png" }, "Up to 10 MB")).toBe("photo-large.png: Up to 10 MB"));

  it("takes any type where the field names none", () => {
    expect(imageFileRefusal({ size: 10, type: "image/webp" }, { maxFileSize: 1000, mimeTypes: [] })).toBeUndefined();
  });
});

describe("pictureByNameAlone", () => {
  const bytes = (...head: number[]) => new Uint8Array([...head, 0, 0, 0, 0, 0, 0, 0, 0]);
  const jpeg = bytes(0xff, 0xd8, 0xff, 0xe0);
  const webp = new TextEncoder().encode("RIFF1234WEBPVP8 ");

  it("tells a text file named as a picture from a picture", async () => {
    expect(await pictureByNameAlone(new Blob(["plain text"], { type: "image/jpeg" }))).toBe(true);
    expect(await pictureByNameAlone(new Blob([], { type: "image/png" }))).toBe(true);
    expect(await pictureByNameAlone(new Blob([jpeg], { type: "image/jpeg" }))).toBe(false);
    expect(await pictureByNameAlone(new Blob([webp], { type: "image/webp" }))).toBe(false);
  });

  it("leaves a picture under another picture's ending, a type it does not know and an unreadable file to the server", async () => {
    expect(await pictureByNameAlone(new Blob([jpeg], { type: "image/png" }))).toBe(false);
    expect(await pictureByNameAlone(new Blob(["%PDF-1.7"], { type: "application/pdf" }))).toBe(false);
    expect(await pictureByNameAlone(new Blob(["<svg/>"], { type: "image/svg+xml" }))).toBe(false);
    const unreadable = Object.assign(new Blob(["x"], { type: "image/png" }), { slice: () => ({ arrayBuffer: () => Promise.reject(new Error("moved")) }) });
    expect(await pictureByNameAlone(unreadable as unknown as Blob)).toBe(false);
  });
});

describe("fileMark", () => {
  it("reads the ending from the name and the hue from the kind of file", () => {
    expect(fileMark("policy.pdf", "application/pdf")).toEqual({ ending: "PDF", hue: "rose" });
    expect(fileMark("roster.XLSX", undefined)).toEqual({ ending: "XLSX", hue: "green" });
    expect(fileMark("notice.hwp", "application/octet-stream")).toEqual({ ending: "HWP", hue: "blue" });
  });

  it("reads the media type where the name has no ending, and marks a file with neither as FILE", () => {
    expect(fileMark("scan", "image/png")).toEqual({ ending: "PNG", hue: "violet" });
    expect(fileMark(undefined, undefined)).toEqual({ ending: "FILE", hue: "slate" });
  });

  it("draws a picture of an ending it does not list in the picture hue", () => {
    expect(fileMark("photo.heic", "image/heic")).toEqual({ ending: "HEIC", hue: "violet" });
  });
});
