import { describe, expect, it } from "vitest";

import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";

const catalogs = { en, ko, ja };

describe("the words an action dialog and a record form hold while the server answers", () => {
  it("say, in every language the kit ships, that the server refused a decision, without a word of saving", () => {
    for (const [language, catalog] of Object.entries(catalogs)) {
      expect(catalog.actionDialog.refused, language).toBeTruthy();
      // A decision is not saved, so it says neither that a save was refused nor that one is in doubt.
      expect(catalog.actionDialog.unconfirmed, language).toBeTruthy();
      expect(catalog.actionDialog.unconfirmed, language).not.toBe(catalog.recordForm.unconfirmed);
      expect(catalog.actionDialog.refused + catalog.actionDialog.unconfirmed, language).not.toMatch(/저장|save|保存/);
    }
  });

  it("give a form's save button a running word in every language, other than the running word of a decision", () => {
    for (const [language, catalog] of Object.entries(catalogs)) {
      expect(catalog.recordForm.saving, language).toBeTruthy();
      expect(catalog.recordForm.saving, language).not.toBe(catalog.actionDialog.running);
    }
  });

  it("write the Korean words in Hangul and the English words without it", () => {
    expect(ko.actionDialog.refused).toMatch(/[가-힣]/);
    expect(ko.recordForm.saving).toMatch(/[가-힣]/);
    expect(en.actionDialog.refused).not.toMatch(/[가-힣]/);
    expect(en.recordForm.saving).not.toMatch(/[가-힣]/);
  });
});

describe("the two verbs over a list that stand side by side on a phone", () => {
  it("are told apart in every language: one changes the stored order, the other the reader's view", () => {
    for (const [language, catalog] of Object.entries(catalogs)) {
      expect(catalog.recordList.reorder, language).not.toBe(catalog.recordList.sort);
    }
  });
});
