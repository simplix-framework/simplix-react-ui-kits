import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import { choiceCardsStyle } from "../record-form.style";

/**
 * A single choice whose options are read with what each one means is drawn as a grid of cards, a
 * label and a description line on each. It is still one radio group: one tab stop, the arrow keys
 * move the choice, and it keeps the field's label, required mark and error like any other field.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  // A radio measures itself; jsdom has no layout to measure.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const options = [
  { value: "CONSOLE", label: "Console", description: "Writes to the server log" },
  { value: "RESEND", label: "Resend", description: "Sends through Resend" },
  { value: "SMTP", label: "SMTP", description: "Sends through a mail server" },
];

function mount(value: string, onSubmit = vi.fn(), choices = options) {
  const sections: RecordFormProps["sections"] = [
    { key: "mail", title: "Mail", columns: 2, fields: [{ key: "via", kind: "radio", cards: true, label: "Sending method", required: true, value, options: choices }] },
  ];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Settings", submitLabel: "Save", sections, onSubmit }) })));
  return onSubmit;
}

const field = () => host?.querySelector('[data-record-field="via"]') as HTMLElement;
const radios = () => [...field().querySelectorAll<HTMLElement>('[role="radio"]')];
const checked = () => radios().find((one) => one.getAttribute("aria-checked") === "true")?.getAttribute("value");

describe("a radio field drawn as choice cards", () => {
  it("draws one radio group of cards, each with its label and description", () => {
    mount("RESEND");
    const group = field().querySelector('[role="radiogroup"]') as HTMLElement;
    expect(group).not.toBeNull();
    expect(group.getAttribute("data-part")).toBe("console-choice-cards");
    const cards = [...field().querySelectorAll('[data-slot="console-choice-card"]')];
    expect(cards).toHaveLength(3);
    expect(cards[1]?.querySelector('[data-slot="console-choice-card-label"]')?.textContent).toBe("Resend");
    expect(cards[1]?.querySelector('[data-slot="console-choice-card-description"]')?.textContent).toBe("Sends through Resend");
    expect(cards.map((card) => card.getAttribute("data-chosen"))).toEqual(["false", "true", "false"]);
  });

  it("names each radio by its label and describes it by its description", () => {
    mount("RESEND");
    const radio = radios()[2] as HTMLElement;
    expect(document.getElementById(radio.getAttribute("aria-labelledby") ?? "")?.textContent).toBe("SMTP");
    expect(document.getElementById(radio.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Sends through a mail server");
  });

  it("keeps the field's label on the group and its required mark", () => {
    mount("RESEND");
    const group = field().querySelector('[role="radiogroup"]') as HTMLElement;
    expect(document.getElementById(group.getAttribute("aria-labelledby") ?? "")?.textContent).toContain("Sending method");
    expect(field().querySelector('[data-slot="field-required"], [aria-hidden="true"]')).not.toBeNull();
    expect(field().textContent).toContain("*");
  });

  it("is one tab stop, which hands the focus to the chosen card", async () => {
    mount("RESEND");
    const group = field().querySelector('[role="radiogroup"]') as HTMLElement;
    const stops = [group, ...radios()].filter((one) => one.tabIndex >= 0);
    expect(stops).toEqual([group]);
    await act(async () => group.focus());
    expect(document.activeElement).toBe(radios()[1]);
  });

  it("moves the choice with the arrow keys", async () => {
    mount("RESEND");
    const second = radios()[1] as HTMLElement;
    await act(async () => second.focus());
    await act(async () => {
      second.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      // The group moves the focus on the next task, and the radio it lands on is chosen as it takes it.
      await new Promise((done) => setTimeout(done, 0));
    });
    expect(checked()).toBe("SMTP");
    expect(document.activeElement).toBe(radios()[2]);
  });

  it("chooses a card by a press on it", async () => {
    mount("RESEND");
    await act(async () => (field().querySelectorAll('[data-slot="console-choice-card"]')[0] as HTMLElement).click());
    expect(checked()).toBe("CONSOLE");
    expect(field().querySelectorAll('[data-slot="console-choice-card"]')[0]?.getAttribute("data-chosen")).toBe("true");
  });

  it("takes the whole row of a two-column section", () => {
    mount("RESEND");
    expect(field().getAttribute("data-part")).toBe("console-choice-field");
  });

  it("says a required choice left empty under the field, like any other field", async () => {
    const onSubmit = mount("");
    await act(async () => (host?.querySelector('button[type="submit"]') as HTMLButtonElement).click());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field().textContent).toContain("recordForm.errors.");
  });
});

describe("a radio field without cards", () => {
  it("draws the row of radio buttons it always drew", () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const sections: RecordFormProps["sections"] = [{ key: "s", fields: [{ key: "via", kind: "radio", label: "Via", value: "SMTP", options }] }];
    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "T", submitLabel: "Save", sections }) })));
    expect(field().querySelector('[data-slot="console-choice-card"]')).toBeNull();
    expect(field().querySelector('[data-part="field-radio-group"]')).not.toBeNull();
    expect(field().getAttribute("data-part")).toBeNull();
  });
});

describe("the columns of choice cards, chosen by how many there are so no card is left alone on a row", () => {
  const optionsOf = (count: number) => Array.from({ length: count }, (_, at) => ({ value: `V${at}`, label: `Option ${at}`, description: `What option ${at} does` }));
  const group = () => field().querySelector('[role="radiogroup"]') as HTMLElement;
  const declared = (count: string) => `${choiceCardsStyle.base} ${(choiceCardsStyle.variants.count as Record<string, string>)[count]}`;

  it("marks the grid with the number of cards it holds", () => {
    for (const [count, mark] of [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "more"], [6, "more"], [9, "more"]] as const) {
      mount("V0", vi.fn(), optionsOf(count));
      expect(group().getAttribute("data-part-count")).toBe(mark);
      act(() => root?.unmount());
      host?.remove();
    }
  });

  it("lays four cards four across where four fit and two and two below that, never three and one", () => {
    const four = declared("4");
    expect(four).toContain("grid-cols-1");
    expect(four).toContain("@sm:grid-cols-2");
    expect(four).toContain("@4xl:grid-cols-4");
    expect(four).not.toContain("grid-cols-3");
  });

  it("lays two, three, five and more cards on the columns they always had", () => {
    for (const count of ["2", "3", "more"]) expect(declared(count).split(" ").sort()).toEqual("grid-cols-1 gap-2 @sm:grid-cols-2 @2xl:grid-cols-3".split(" ").sort());
  });

  it("lays a lone card across the whole width", () => {
    expect(declared("1")).not.toMatch(/grid-cols-[2-9]/);
  });
});
