import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * A card of a choice drawn as cards can be disabled, with the reason said once under the cards, and
 * can carry a badge beside its label, which the radio reads as part of its description.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Element.prototype.scrollIntoView = vi.fn();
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
  { value: "UNIFIED", label: "Unified", description: "Our own standard", badge: { label: "Default", tone: "neutral" as const } },
  { value: "PIPA", label: "PIPA", description: "The act" },
  { value: "CUSTOM", label: "Custom", description: "Your own values", disabled: "Change a period to use it" },
];

function mount(value: string, cards = true) {
  const sections: RecordFormProps["sections"] = [
    { key: "standard", title: "Standard", fields: [{ key: "standard", kind: "radio", cards, label: "Standard", value, options }] },
  ];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections }) })));
}

const field = () => host?.querySelector('[data-record-field="standard"]') as HTMLElement;
const radios = () => [...field().querySelectorAll<HTMLElement>('[role="radio"]')];
const cards = () => [...field().querySelectorAll<HTMLElement>('[data-slot="console-choice-card"]')];
const checked = () => radios().find((one) => one.getAttribute("aria-checked") === "true")?.getAttribute("value");
const press = (element: HTMLElement | undefined) => act(async () => element?.click());
const nameOf = (radio: HTMLElement | undefined) => document.getElementById(radio?.getAttribute("aria-labelledby") ?? "")?.textContent;
const descriptionsOf = (radio: HTMLElement | undefined) =>
  (radio?.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean).map((id) => document.getElementById(id)?.textContent);

describe("a choice card that can be disabled and carry a badge", () => {
  it("never chooses a disabled card by a press", async () => {
    mount("PIPA");
    await press(cards()[2]);
    expect(checked()).toBe("PIPA");
    expect(radios()[2]?.hasAttribute("data-disabled")).toBe(true);
  });

  it("skips a disabled card with the arrow keys", async () => {
    mount("PIPA");
    const second = radios()[1] as HTMLElement;
    await act(async () => second.focus());
    await act(async () => {
      second.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      await new Promise((done) => setTimeout(done, 0));
    });
    expect(checked()).toBe("UNIFIED");
  });

  it("draws a badge beside its label and reads it in the description, not the name", () => {
    mount("PIPA");
    const title = cards()[0]?.querySelector('[data-slot="console-choice-card-title"]');
    expect(title?.querySelector('[data-slot="console-choice-card-label"]')?.textContent).toBe("Unified");
    expect(title?.textContent).toContain("Default");
    expect(nameOf(radios()[0])).toBe("Unified");
    expect(descriptionsOf(radios()[0])).toEqual(["Default", "Our own standard"]);
  });

  it("says why a card is disabled once, under the cards", () => {
    mount("PIPA");
    expect(field().textContent?.split("Change a period to use it")).toHaveLength(2);
  });

  it("says why an option is disabled once under a plain radio field too", () => {
    mount("PIPA", false);
    expect(cards()).toHaveLength(0);
    expect(radios()).toHaveLength(3);
    expect(field().textContent?.split("Change a period to use it")).toHaveLength(2);
  });

  it("default: draws an option without the new properties as before", () => {
    mount("PIPA");
    expect(cards()[1]?.querySelector('[data-slot="console-choice-card-title"]')).toBeNull();
    expect(cards()[1]?.querySelector(':scope > [data-slot="console-choice-card-label"]')).not.toBeNull();
    expect(radios()[1]?.hasAttribute("disabled")).toBe(false);
    expect(descriptionsOf(radios()[1])).toEqual(["The act"]);
  });
});
