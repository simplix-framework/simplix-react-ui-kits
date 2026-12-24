import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import type { RecordFormPart } from "../record-form-types";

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

/** A body of the screen's own: a count it raises, the mode it reads from the form, and what a refusal said of it. */
function body(part: RecordFormPart): ReactNode {
  const count = typeof part.value === "number" ? part.value : 0;
  return createElement(
    "div",
    { "data-testid": "body" },
    createElement("button", { type: "button", "data-testid": "raise", disabled: part.disabled, onClick: () => part.onChange(count + 1) }, String(count)),
    createElement("span", { "data-testid": "mode" }, String(part.values.mode ?? "")),
    createElement("span", { "data-testid": "message" }, part.message ? "marked" : ""),
    createElement("span", { "data-testid": "refused" }, Object.entries(part.refused).map(([path, message]) => `${path}=${message}`).join(";")),
  );
}

const sections = (extra: Partial<{ disabled: boolean }> = {}): RecordFormProps["sections"] => [
  {
    key: "s",
    fields: [
      { key: "mode", kind: "text", label: "Mode", value: "score" },
      { key: "exam", kind: "part", label: "Exam", value: 2, render: body, ...(extra.disabled ? { disabled: true } : {}) },
    ],
  },
];

async function mount(props: Partial<RecordFormProps> = {}, extra: Partial<{ disabled: boolean }> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Course", submitLabel: "Save", sections: sections(extra), ...props }) }));
    await Promise.resolve();
  });
  return host;
}

const submit = async (form: HTMLElement) =>
  act(async () => {
    form.querySelector<HTMLFormElement>("form")?.requestSubmit();
    await Promise.resolve();
    await Promise.resolve();
  });

describe("a part of a RecordForm the screen draws itself", () => {
  it("draws the body on its value and on the form's other values, under the field's label", async () => {
    const form = await mount();
    expect(form.querySelector('[data-record-field="exam"]')?.textContent).toContain("Exam");
    expect(form.querySelector('[data-testid="raise"]')?.textContent).toBe("2");
    expect(form.querySelector('[data-testid="mode"]')?.textContent).toBe("score");
  });

  it("keeps what the body writes, and sends it with the other fields", async () => {
    const sent = vi.fn();
    const form = await mount({ onSubmit: sent });
    act(() => form.querySelector<HTMLButtonElement>('[data-testid="raise"]')?.click());
    expect(form.querySelector('[data-testid="raise"]')?.textContent).toBe("3");
    await submit(form);
    expect(sent.mock.calls[0]?.[0]).toMatchObject({ mode: "score", exam: 3 });
  });

  it("hands the body what a refusal says of the part and of what is inside it, by the server's own paths", async () => {
    const refuse = vi.fn(async () => {
      throw Object.assign(new Error("refused"), { errors: [{ field: "exam.sections[0].name", message: "Name it" }, { field: "exam.questions[1].points", message: "Give it points" }, { field: "mode", message: "Not this mode" }] });
    });
    const form = await mount({ onSubmit: refuse });
    await submit(form);
    await vi.waitFor(() => expect(form.querySelector('[data-testid="refused"]')?.textContent).toBe("exam.sections[0].name=Name it;exam.questions[1].points=Give it points"));
  });

  it("says under the field only what was said of the part as a whole", async () => {
    const inside = vi.fn(async () => {
      throw Object.assign(new Error("refused"), { errors: [{ field: "exam.sections[0].name", message: "Name it" }] });
    });
    const form = await mount({ onSubmit: inside });
    await submit(form);
    await vi.waitFor(() => expect(form.querySelector('[data-testid="refused"]')?.textContent).toBe("exam.sections[0].name=Name it"));
    // The message is drawn once, by the body.
    expect(form.querySelector('[data-record-field="exam"]')?.textContent?.split("Name it").length).toBe(2);
  });

  it("says under the field what was said of the part itself", async () => {
    const whole = vi.fn(async () => {
      throw Object.assign(new Error("refused"), { errors: [{ field: "exam", message: "No question" }] });
    });
    const form = await mount({ onSubmit: whole });
    await submit(form);
    await vi.waitFor(() => expect(form.querySelector('[data-testid="refused"]')?.textContent).toBe("exam=No question"));
    // Once by the body, once by the field.
    expect(form.querySelector('[data-record-field="exam"]')?.textContent?.split("No question").length).toBe(3);
  });

  it("says under the field what the screen's own check says of the part, before any submit, and tells the body of it", async () => {
    const sent = vi.fn();
    const form = await mount({ onSubmit: sent, fieldErrors: (values) => (values.exam === 2 ? { exam: "Two is not enough" } : {}) });
    const exam = () => form.querySelector('[data-record-field="exam"]')?.textContent;
    expect(exam()).toContain("Two is not enough");
    expect(form.querySelector('[data-testid="message"]')?.textContent).toBe("marked");
    await submit(form);
    expect(sent).not.toHaveBeenCalled();
    act(() => form.querySelector<HTMLButtonElement>('[data-testid="raise"]')?.click());
    expect(exam()).not.toContain("Two is not enough");
    expect(form.querySelector('[data-testid="message"]')?.textContent).toBe("");
  });

  it("tells the body when the field is disabled", async () => {
    const form = await mount({}, { disabled: true });
    expect(form.querySelector<HTMLButtonElement>('[data-testid="raise"]')?.disabled).toBe(true);
  });
});
