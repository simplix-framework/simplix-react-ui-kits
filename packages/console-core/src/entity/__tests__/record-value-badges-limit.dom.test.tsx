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

const badges = [{ label: "Kiosk" }, { label: "Desk" }, { label: "Mobile QR" }];
const labels = (drawn: HTMLElement) => [...drawn.querySelectorAll('[data-slot="status-badge"]')].map((one) => one.textContent);
const more = (drawn: HTMLElement) => drawn.querySelector<HTMLElement>('[data-slot="console-record-badges-more"]');

describe("badges with a limit", () => {
  it("draws every badge where no limit is given", () => {
    const drawn = draw({ badges });
    expect(labels(drawn)).toEqual(["Kiosk", "Desk", "Mobile QR"]);
    expect(more(drawn)).toBeNull();
  });

  it("folds the badges past the limit into one count that names them and takes focus", () => {
    const drawn = draw({ badges, limit: 1 });
    expect(labels(drawn)).toEqual(["Kiosk", "+2"]);
    expect(more(drawn)?.getAttribute("aria-label")).toBe("Desk, Mobile QR");
    expect(more(drawn)?.tabIndex).toBe(0);
  });

  it("draws no count where the badges fit the limit", () => {
    const drawn = draw({ badges: badges.slice(0, 2), limit: 2 });
    expect(labels(drawn)).toEqual(["Kiosk", "Desk"]);
    expect(more(drawn)).toBeNull();
  });

  it("draws one badge at least, whatever the limit", () => {
    expect(labels(draw({ badges, limit: 0 }))).toEqual(["Kiosk", "+2"]);
  });
});
