import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordValueView, type RecordValue } from "../record-value";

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

describe("a code value drawn for display", () => {
  it("draws the code in the display part, a code element of its own", () => {
    const drawn = draw({ text: "K7Q2-9XM4", code: "display" });
    const code = drawn.querySelector<HTMLElement>('[data-slot="console-record-code-display"]');
    expect(code?.tagName).toBe("CODE");
    expect(code?.textContent).toBe("K7Q2-9XM4");
  });

  it("leaves a plain code value in the body size", () => {
    const drawn = draw({ text: "K7Q2-9XM4", code: true });
    expect(drawn.querySelector('[data-slot="console-record-code-display"]')).toBeNull();
    expect(drawn.querySelector("code")?.textContent).toBe("K7Q2-9XM4");
  });
});
