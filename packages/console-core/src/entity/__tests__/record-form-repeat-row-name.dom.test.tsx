import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import { RecordForm, type RecordFormProps } from "../record-form";

/** What a repeated field calls a row, as the group its fields stand in and on its buttons: the noun the field gives, and "row" where it gives none. */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function names(rowName?: string): (string | null | undefined)[] {
  const sections: RecordFormProps["sections"] = [
    { key: "s", fields: [{ key: "steps", kind: "repeat", label: "Steps", initialRows: 2, ordered: true, rowName, columns: [{ key: "role", kind: "text", label: "Role" }, { key: "approver", kind: "text", label: "Approver" }] }] },
  ];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Type", submitLabel: "Save", sections }) })));
  const second = host.querySelectorAll('[data-repeat-row="1"] button');
  return [host.querySelector("[data-repeat-add]")?.textContent, host.querySelector('[data-repeat-row="1"]')?.getAttribute("aria-label"), ...[...second].map((button) => button.getAttribute("aria-label"))];
}

/** A sentence of the catalog with its values written in. */
const said = (sentence: string, name: string) => sentence.replace("{{name}}", name).replace("{{row, number}}", "2");

describe("the buttons of a repeated field", () => {
  it("name a row by the noun the field gives it", () => {
    expect(names("step")).toEqual(["recordForm.addNamedRow", "recordForm.namedRow", "recordForm.moveNamedRowUp", "recordForm.moveNamedRowDown", "recordForm.removeNamedRow"]);
  });

  it("say row where the field gives no noun", () => {
    expect(names()).toEqual(["recordForm.addRow", "recordForm.row", "recordForm.moveRowUp", "recordForm.moveRowDown", "recordForm.removeRow"]);
  });

  it.each([
    ["ko", ko, "단계", ["단계 추가", "2번째 단계", "2번째 단계 위로 이동", "2번째 단계 아래로 이동", "2번째 단계 삭제"]],
    ["en", en, "step", ["Add step", "step 2", "Move step 2 up", "Move step 2 down", "Remove step 2"]],
    ["ja", ja, "ステップ", ["ステップを追加", "2番目のステップ", "2番目のステップを上へ移動", "2番目のステップを下へ移動", "2番目のステップを削除"]],
  ] as const)("read as a sentence with the noun in it (%s)", (_, { recordForm }, name, expected) => {
    expect([recordForm.addNamedRow, recordForm.namedRow, recordForm.moveNamedRowUp, recordForm.moveNamedRowDown, recordForm.removeNamedRow].map((one) => said(one, name))).toEqual(expected);
  });
});
