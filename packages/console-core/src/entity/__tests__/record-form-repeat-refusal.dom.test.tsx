import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ClientRefusal, RecordForm, type RecordFormProps } from "../record-form";

/**
 * A repeat field says two different things. The form's own check of the list is about its being
 * empty, and once it has rows each row says what it lacks. A refusal said of the list as a whole
 * (the rows together are not accepted) has no row to stand on, so it is drawn under the field
 * whatever the list holds.
 */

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

const sections: RecordFormProps["sections"] = [
  {
    key: "s",
    fields: [
      {
        key: "people",
        kind: "repeat",
        label: "People",
        required: true,
        initialRows: 1,
        rows: [{ name: "Kim" }],
        columns: [{ key: "name", kind: "text", label: "Name" }],
      },
    ],
  },
];

async function submitWith(onSubmit: RecordFormProps["onSubmit"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit }) })));
  const send = [...(host.querySelectorAll("button") ?? [])].find((button) => button.textContent === "Send");
  await act(async () => {
    send?.click();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("a refusal said of a repeat field", () => {
  it("is drawn under the field while the list has rows", async () => {
    await submitWith(() => Promise.reject(new ClientRefusal([{ field: "people", message: "Every person needs an escort" }])));
    const field = host?.querySelector('[data-record-field="people"]');
    expect(field?.textContent).toContain("Every person needs an escort");
  });

  it("draws a refusal said of one cell on that cell's row, once", async () => {
    await submitWith(() => Promise.reject(new ClientRefusal([{ field: "people[0].name", message: "This name is already invited" }])));
    const field = host?.querySelector('[data-record-field="people"]');
    expect(field?.textContent).toContain("This name is already invited");
    expect(field?.textContent?.split("This name is already invited").length).toBe(2);
  });

  it("draws a refusal said of the list beside one said of a cell", async () => {
    await submitWith(() =>
      Promise.reject(
        new ClientRefusal([
          { field: "people", message: "Every person needs an escort" },
          { field: "people[0].name", message: "This name is already invited" },
        ]),
      ),
    );
    const field = host?.querySelector('[data-record-field="people"]');
    expect(field?.textContent).toContain("Every person needs an escort");
    expect(field?.textContent).toContain("This name is already invited");
  });

  it("draws under the list a refusal of a column the rows do not draw", async () => {
    await submitWith(() => Promise.reject(new ClientRefusal([{ field: "people[0].badge", message: "This badge is taken" }])));
    const field = host?.querySelector('[data-record-field="people"]');
    expect(field?.textContent).toContain("This badge is taken");
  });

  it("draws under the list a refusal of a row that is not on screen", async () => {
    await submitWith(() => Promise.reject(new ClientRefusal([{ field: "people[4].name", message: "The fifth person is refused" }])));
    const field = host?.querySelector('[data-record-field="people"]');
    expect(field?.textContent).toContain("The fifth person is refused");
  });

  it("draws a refusal of a drawn cell on its row and one of an undrawn part under the list", async () => {
    await submitWith(() =>
      Promise.reject(
        new ClientRefusal([
          { field: "people[0].name", message: "This name is already invited" },
          { field: "people[0].badge.code", message: "The badge code is malformed" },
        ]),
      ),
    );
    const field = host?.querySelector('[data-record-field="people"]');
    expect(field?.textContent?.split("This name is already invited").length).toBe(2);
    expect(field?.textContent).toContain("The badge code is malformed");
  });

  it("draws nothing under a list the form's own check accepts", async () => {
    await submitWith(() => Promise.resolve());
    const field = host?.querySelector('[data-record-field="people"]');
    expect(field?.textContent).not.toContain("Every person needs an escort");
  });
});
