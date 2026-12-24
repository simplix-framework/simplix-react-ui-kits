import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { fireEvent } from "@testing-library/react";
import { UIProvider, type EntitySearch } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm } from "../record-form";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const QUESTIONS = [
  { value: "q1", label: "Helmet" },
  { value: "q2", label: "Exit" },
  { value: "q3", label: "Badge" },
];

/** A form whose one field collects several records; the search hands a new array on every render, as a filtering caller does. */
function Picker({ seen }: { seen: (values: unknown) => void }) {
  const [, setTyped] = useState("");
  const search: EntitySearch = { options: QUESTIONS.map((option) => ({ ...option })), loading: false, hasMore: false, onSearch: setTyped };
  return createElement(RecordForm, {
    title: "Questions",
    submitLabel: "Save",
    sections: [{ key: "s", title: "S", fields: [{ key: "questionIds", kind: "referenceMulti" as const, label: "Questions", value: [], search }] }],
    onSubmit: (values: Readonly<Record<string, unknown>>) => seen(values.questionIds),
  });
}

async function draw(seen: (values: unknown) => void = () => {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(Picker, { seen }) }));
    await Promise.resolve();
  });
}

async function press(element: Element) {
  await act(async () => {
    fireEvent.click(element);
    await Promise.resolve();
  });
}

const listbox = () => document.querySelector('[role="listbox"]');
const rows = () => [...document.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]')];
const row = (name: string) => rows().find((node) => node.textContent?.trim() === name)!;
const badges = () => [...(host?.querySelectorAll('[data-slot="badge"]') ?? [])].map((badge) => badge.textContent?.trim());

describe("a record form field that collects several records", () => {
  it("keeps its list open while records are picked one after another", async () => {
    await draw();
    await press(document.querySelector('[role="combobox"]')!);
    expect(rows().map((node) => node.textContent?.trim())).toEqual(["Helmet", "Exit", "Badge"]);
    await press(row("Helmet"));
    expect(listbox()).not.toBeNull();
    await press(row("Badge"));
    expect(listbox()).not.toBeNull();
    expect(badges()).toEqual(["Helmet", "Badge"]);
  });

  it("marks what is picked in the list, and a second press takes a record back", async () => {
    await draw();
    await press(document.querySelector('[role="combobox"]')!);
    await press(row("Helmet"));
    await press(row("Exit"));
    expect(rows().map((node) => node.getAttribute("aria-selected"))).toEqual(["true", "true", "false"]);
    await press(row("Helmet"));
    expect(rows().map((node) => node.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
    expect(badges()).toEqual(["Exit"]);
    expect(listbox()).not.toBeNull();
  });

  it("closes on Escape and keeps what was picked", async () => {
    await draw();
    await press(document.querySelector('[role="combobox"]')!);
    await press(row("Exit"));
    await act(async () => {
      fireEvent.keyDown(document.querySelector('[role="listbox"]')!, { key: "Escape" });
      await Promise.resolve();
    });
    expect(listbox()).toBeNull();
    expect(badges()).toEqual(["Exit"]);
  });

  // jsdom lays nothing out, so what lets a long name take more lines is read from the badge itself.
  it("lets a name longer than the field go on over more lines, the remove control beside it", async () => {
    await draw();
    await press(document.querySelector('[role="combobox"]')!);
    await press(row("Helmet"));
    const badge = host?.querySelector('[data-slot="badge"]');
    expect(badge?.className).toContain("max-w-full");
    expect(badge?.className).toContain("whitespace-normal");
    expect(badge?.querySelector("button")).not.toBeNull();
  });
});
