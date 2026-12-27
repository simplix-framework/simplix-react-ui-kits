import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/** An option of a select that cannot be chosen now stays in the list and says why beside its name. */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const options = [
  { value: "desk", label: "Desk" },
  { value: "gate", label: "Gate kiosk", disabled: "No card dispenser" },
  { value: "lobby", label: "Lobby kiosk", disabled: true },
];

async function opened() {
  const sections: RecordFormProps["sections"] = [{ key: "place", title: "Place", fields: [{ key: "place", kind: "select", label: "Place", value: "desk", options }] }];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Card", submitLabel: "Save", sections }) })));
  const trigger = host.querySelector<HTMLElement>('[role="combobox"]');
  await act(async () => {
    trigger?.focus();
    trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await new Promise((done) => setTimeout(done, 0));
  });
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}

describe("an option of a select that cannot be chosen", () => {
  it("is drawn closed, with its reason beside its name, and an open one says nothing", async () => {
    const drawn = await opened();
    expect(drawn.map((option) => [option.getAttribute("aria-disabled") ?? "false", option.textContent])).toEqual([
      ["false", "Desk"],
      ["true", "Gate kioskNo card dispenser"],
      ["true", "Lobby kiosk"],
    ]);
  });
});
