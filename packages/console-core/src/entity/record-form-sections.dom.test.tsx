import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "./record-form";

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

const sections = (enabled: boolean): RecordFormProps["sections"] => [
  { key: "exam", title: "Exam", fields: [{ key: "use", kind: "text", label: "Use an exam", value: enabled ? "on" : "off" }] },
  {
    key: "pass",
    title: "Pass mark",
    fields: [
      { key: "mode", kind: "text", label: "Mode", value: "SCORE", shownWhen: { field: "use", is: ["on"] } },
      { key: "mark", kind: "number", label: "Mark", value: 80, shownWhen: [{ field: "use", is: ["on"] }, { field: "mode", is: ["SCORE"] }] },
    ],
  },
];

async function mount(enabled: boolean) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Course", submitLabel: "Save", sections: sections(enabled) }) }));
    await Promise.resolve();
  });
  return host;
}

describe("the sections of a RecordForm", () => {
  it("draws a section while one of its fields is drawn", async () => {
    const form = await mount(true);
    expect(form.textContent).toContain("Pass mark");
    expect(form.querySelector('[data-record-field="mark"]')).not.toBeNull();
  });

  it("draws no heading for a section none of whose fields is drawn", async () => {
    const form = await mount(false);
    expect(form.textContent).toContain("Exam");
    expect(form.textContent).not.toContain("Pass mark");
    expect(form.querySelector('[data-record-field="mode"]')).toBeNull();
  });
});
