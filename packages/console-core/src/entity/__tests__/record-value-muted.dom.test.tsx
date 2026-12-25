import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { copyTextOf, RecordValueView, type RecordValue } from "../record-value";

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

function draw(value: RecordValue): HTMLElement {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root?.render(createElement(UIProvider, { children: createElement(RecordValueView, { value }) }));
  });
  return host;
}

const inks = (drawn: HTMLElement) => [...drawn.querySelectorAll("[class*=muted], [data-tone=muted]")].map((one) => one.textContent);

describe("a text that says more when it is pointed at", () => {
  const titles = (drawn: HTMLElement) => [...drawn.querySelectorAll("[title]")].map((one) => one.getAttribute("title"));

  it("carries it over its text and its second line, and as a block of prose", () => {
    expect(titles(draw({ text: "Kim Minsu", sub: "Account", title: "01a2-key" }))).toEqual(["01a2-key"]);
    act(() => root?.unmount());
    host?.remove();
    expect(titles(draw({ text: "1. Kim Minsu\n2. Lee Jieun", block: "prose", title: "1. a1\n2. a2" }))).toEqual(["1. a1\n2. a2"]);
  });

  it("copies the text drawn, not what the pointer reads", () => {
    expect(copyTextOf({ text: "Kim Minsu", title: "01a2-key" })).toBe("Kim Minsu");
  });
});

describe("a muted text", () => {
  it("stands in the muted ink, where the same text without it does not", () => {
    expect(inks(draw({ text: "Whole company", muted: true }))).toEqual(["Whole company"]);
    act(() => root?.unmount());
    host?.remove();
    expect(inks(draw({ text: "Whole company" }))).toEqual([]);
  });

  it("is still the text of the value", () => {
    expect(draw({ text: "Whole company", muted: true }).textContent).toBe("Whole company");
    expect(copyTextOf({ text: "Whole company", muted: true })).toBe("Whole company");
  });
});
