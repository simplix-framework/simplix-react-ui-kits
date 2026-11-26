import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "./record-form";

/**
 * A repeated row lays its cells out in a grid beside its remove button. The grid sits in a
 * container-query wrapper, which takes no width of its own in the row's flex line, so the wrapper
 * has to stand in an element that takes the row's spare width: without it every cell is drawn at no width.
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
        initialRows: 1,
        columns: [
          { key: "name", kind: "text", label: "Name" },
          { key: "email", kind: "email", label: "Email" },
        ],
      },
    ],
  },
];

function mount() {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections }) })));
}

describe("a repeated row of a RecordForm", () => {
  it("stands its grid's container-query wrapper in an element that takes the row's spare width", () => {
    mount();
    const row = host?.querySelector('[data-part="repeat-row"]');
    expect(row).not.toBeNull();
    const wrapper = row?.querySelector(".\\@container");
    expect(wrapper).not.toBeNull();
    // The wrapper's parent is a line of its own that grows, not the row's flex line itself.
    const cells = wrapper?.parentElement;
    expect(cells?.className).toContain("flex-1");
    expect(cells?.className).toContain("min-w-0");
    expect(cells?.querySelector("button")).toBeNull();
    // The cells are drawn inside the wrapper, one input per column.
    expect(wrapper?.querySelectorAll("input")).toHaveLength(2);
  });
});

describe("a repeat field with a cap and a cell shown by its row", () => {
  const capped = [
    {
      key: "s",
      title: "S",
      fields: [
        {
          key: "steps",
          kind: "repeat" as const,
          label: "Steps",
          initialRows: 2,
          maxRows: 2,
          rows: [
            { role: "HOST", approver: "" },
            { role: "NAMED", approver: "" },
          ],
          columns: [
            { key: "role", label: "Role", kind: "text" as const },
            { key: "approver", label: "Approver", kind: "text" as const, shownWhen: { field: "role", is: ["NAMED"] } },
          ],
        },
      ],
    },
  ];

  it("draws a cell only on the rows whose other cell asks for it, and adds no row past the cap", () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Type", submitLabel: "Save", sections: capped }) })));
    const rows = [...(host?.querySelectorAll('[data-part="repeat-row"]') ?? [])];
    expect(rows).toHaveLength(2);
    expect(rows[0]?.querySelectorAll("input")).toHaveLength(1);
    expect(rows[1]?.querySelectorAll("input")).toHaveLength(2);
    const add = [...(host?.querySelectorAll("button") ?? [])].find((button) => button.textContent?.includes("recordForm.addRow"));
    expect(add?.disabled).toBe(true);
  });
});
