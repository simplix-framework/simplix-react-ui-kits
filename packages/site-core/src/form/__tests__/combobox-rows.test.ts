import { describe, expect, it } from "vitest";

import { comboboxRows } from "../combobox-rows";

const COUNTRIES = [
  { value: "GH", label: "가나", keywords: ["Ghana", "GH"] },
  { value: "KR", label: "대한민국", keywords: ["South Korea", "KR"] },
  { value: "US", label: "미국", keywords: ["United States", "US"] },
  { value: "KP", label: "북한", keywords: ["North Korea", "KP"] },
  { value: "UA", label: "우크라이나", keywords: ["Ukraine", "UA"] },
  { value: "JP", label: "일본", keywords: ["Japan", "JP"] },
  { value: "CI", label: "코트디부아르", keywords: ["Côte d’Ivoire", "CI"] },
];
const found = (query: string) => comboboxRows(COUNTRIES, query).rows.map((row) => row.value);

describe("what a typed query finds", () => {
  it.each([
    ["the label, by any part of it", "민국", ["KR"]],
    ["a name in another language, by the start of a word", "korea", ["KR", "KP"]],
    ["a code, whatever its case", "jp", ["JP"]],
    ["the row whose code is the query first", "kr", ["KR"]],
    ["a query typed in full width", "ＪＰ", ["JP"]],
    ["a name without its accents", "cote", ["CI"]],
    ["nothing where no word begins with it", "rea", []],
  ])("%s", (_, query, values) => {
    expect(found(query)).toEqual(values);
  });

  it("puts what the query names whole ahead of what only holds it", () => {
    const rows = [
      { value: "a", label: "United States Minor Outlying Islands", keywords: ["UM"] },
      { value: "b", label: "United States", keywords: ["US"] },
    ];
    expect(comboboxRows(rows, "united states").rows.map((row) => row.value)).toEqual(["b", "a"]);
  });

  it("puts the names that begin with it ahead of those that hold it further on", () => {
    const rows = ["독일", "아일랜드", "일본"].map((label) => ({ value: label, label }));
    expect(comboboxRows(rows, "일").rows.map((row) => row.value)).toEqual(["일본", "독일", "아일랜드"]);
  });

  it("finds a name in katakana while it stands in hiragana", () => {
    const rows = ["アメリカ合衆国", "ドイツ"].map((label) => ({ value: label, label }));
    expect(["あめ", "どいつ"].map((query) => comboboxRows(rows, query).rows.map((row) => row.value))).toEqual([["アメリカ合衆国"], ["ドイツ"]]);
  });

  // Compared by syllables the list would empty between two keys.
  it.each([
    ["KR", ["ㄷ", "대", "댛", "대하", "대한", "대한ㅁ", "대한미", "대한민"]],
    ["UA", ["ㅇ", "우", "웈", "우크", "우클", "우크라"]],
    ["GH", ["ㄱ", "가", "간", "가나"]],
  ])("keeps %s in the list at every key on the way to its Korean name", (value, typed) => {
    for (const text of typed) expect(found(text), text).toContain(value);
  });

  it("tells two Korean names of like letters apart once they differ", () => {
    expect(found("대한민국")).toEqual(["KR"]);
    expect(found("북하")).toEqual(["KP"]);
    expect(found("미국")).toEqual(["US"]);
  });
});

describe("the options offered first", () => {
  it("stand at the head in the order given, once, and the last of them is named", () => {
    const { rows, leadEnd } = comboboxRows(COUNTRIES, "", ["JP", "KR"]);
    expect(rows.map((row) => row.value)).toEqual(["JP", "KR", "GH", "US", "KP", "UA", "CI"]);
    expect(leadEnd).toBe("KR");
  });

  it("leave out what the list does not hold, and keep their place among the rest once something is typed", () => {
    expect(comboboxRows(COUNTRIES, "", ["XX", "JP"]).leadEnd).toBe("JP");
    const typed = comboboxRows(COUNTRIES, "korea", ["KP"]);
    expect(typed.rows.map((row) => row.value)).toEqual(["KR", "KP"]);
    expect(typed.leadEnd).toBeNull();
  });

  it("set nothing apart where nothing follows them", () => {
    expect(comboboxRows(COUNTRIES.slice(0, 1), "", ["GH"]).leadEnd).toBeNull();
    expect(comboboxRows(COUNTRIES, "").leadEnd).toBeNull();
  });
});

describe("an application's own search", () => {
  it("draws what it answers in its order, and leaves out what the list does not hold", () => {
    const { rows, leadEnd } = comboboxRows(COUNTRIES, "한국", ["JP"], () => ["KR", "XX", "KP"]);
    expect(rows.map((row) => row.value)).toEqual(["KR", "KP"]);
    expect(leadEnd).toBeNull();
  });

  it("is not asked while nothing is typed", () => {
    const { rows, leadEnd } = comboboxRows(COUNTRIES, " ", ["JP"], () => []);
    expect(rows).toHaveLength(COUNTRIES.length);
    expect(leadEnd).toBe("JP");
  });
});
