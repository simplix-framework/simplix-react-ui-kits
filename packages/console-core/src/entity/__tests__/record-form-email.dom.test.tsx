import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordFieldView } from "../record-form-fields";
import type { RecordFormField } from "../record-form-types";

/** An email address typed in full-width characters reaches the form as the address it stands for. */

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

function draw(kind: "email" | "text", suggestions?: readonly string[]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const told: unknown[] = [];
  const field = { key: "one", kind, label: "One", suggestions } as RecordFormField;
  function Form() {
    const [value, setValue] = useState<unknown>("");
    return createElement(RecordFieldView, { field, value, onChange: (next: unknown) => (told.push(next), setValue(next)) });
  }
  act(() => root?.render(createElement(UIProvider, { children: createElement(Form) })));
  const box = host.querySelector("input");
  if (!box) throw new Error("no input was drawn");
  const type = (text: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(box, text);
      box.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const compose = (name: "compositionstart" | "compositionend") => act(() => void box.dispatchEvent(new CompositionEvent(name, { bubbles: true })));
  return { box, told, type, compose };
}

describe("an email field", () => {
  it.each([undefined, ["used@example.com"]])("tells the form the half-width address (suggestions %s)", (suggestions) => {
    const { box, told, type } = draw("email", suggestions);
    expect(box.type).toBe("email");
    type("ｅｘｐｌｏｒｅ＋ｃ８５＠ｅｘａｍｐｌｅ．ｃｏｍ");
    expect(told.at(-1)).toBe("explore+c85@example.com");
    expect(box.value).toBe("explore+c85@example.com");
  });

  it("leaves the text alone while the input method composes it", () => {
    const { box, told, type, compose } = draw("email");
    compose("compositionstart");
    type("ｅｘ");
    expect(told).toEqual([]);
    expect(box.value).toBe("ｅｘ");
    compose("compositionend");
    expect(told.at(-1)).toBe("ex");
    expect(box.value).toBe("ex");
  });

  it("keeps a text field's characters as they are typed", () => {
    const { box, told, type } = draw("text");
    expect(box.type).toBe("text");
    type("ＡＢＣ商事");
    expect(told.at(-1)).toBe("ＡＢＣ商事");
  });
});
