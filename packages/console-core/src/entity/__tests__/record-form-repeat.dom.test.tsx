import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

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

describe("a repeat field whose order is part of the answer", () => {
  const ordered = (isOrdered: boolean): RecordFormProps["sections"] => [
    {
      key: "s",
      fields: [
        {
          key: "steps",
          kind: "repeat",
          label: "Steps",
          initialRows: 3,
          ordered: isOrdered,
          rows: [{ name: "first" }, { name: "second" }, { name: "third" }],
          columns: [{ key: "name", kind: "text", label: "Name" }],
        },
      ],
    },
  ];
  const draw = (isOrdered: boolean) => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Order", submitLabel: "Save", sections: ordered(isOrdered) }) })));
    return host;
  };
  const names = (form: HTMLElement) => [...form.querySelectorAll<HTMLInputElement>('[data-part="repeat-row"] input')].map((input) => input.value);
  const movers = (form: HTMLElement, row: number) => [...(form.querySelectorAll('[data-part="repeat-row"]')[row]?.querySelectorAll<HTMLButtonElement>("button") ?? [])];

  it("moves a row up and down from the row's own controls", () => {
    const form = draw(true);
    expect(names(form)).toEqual(["first", "second", "third"]);
    // Up, down, remove: the middle row holds all three.
    expect(movers(form, 1)).toHaveLength(3);
    act(() => movers(form, 1)[0]?.click());
    expect(names(form)).toEqual(["second", "first", "third"]);
    act(() => movers(form, 1)[1]?.click());
    expect(names(form)).toEqual(["second", "third", "first"]);
  });

  it("holds the first row from moving up and the last from moving down", () => {
    const form = draw(true);
    expect(movers(form, 0)[0]?.disabled).toBe(true);
    expect(movers(form, 0)[1]?.disabled).toBe(false);
    expect(movers(form, 2)[1]?.disabled).toBe(true);
  });

  it("draws no control that moves a row where the order says nothing", () => {
    const form = draw(false);
    expect(movers(form, 1)).toHaveLength(1);
  });
});

describe("a text field that offers values already in use", () => {
  it("lists them under the input and takes a value that is not among them", () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const sectionsWithOffer: RecordFormProps["sections"] = [{ key: "s", fields: [{ key: "category", kind: "text", label: "Category", suggestions: ["Safety", "Hygiene", "Safety"] }] }];
    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Q", submitLabel: "Save", sections: sectionsWithOffer }) })));
    const input = host.querySelector<HTMLInputElement>("input");
    const list = host.querySelector("datalist");
    expect(input?.getAttribute("list")).toBe(list?.id);
    expect([...(list?.querySelectorAll("option") ?? [])].map((option) => option.getAttribute("value"))).toEqual(["Safety", "Hygiene"]);
  });

  it("draws no list where nothing is offered", () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Q", submitLabel: "Save", sections: [{ key: "s", fields: [{ key: "category", kind: "text", label: "Category" }] }] }) })));
    expect(host.querySelector("datalist")).toBeNull();
    expect(host.querySelector("input")?.hasAttribute("list")).toBe(false);
  });
});

describe("a cell marked fullRow", () => {
  const wide: RecordFormProps["sections"] = [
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
            { key: "email", kind: "email", label: "Email", fullRow: true },
            { key: "language", kind: "text", label: "Language" },
          ],
        },
      ],
    },
  ];

  it("takes the whole row of its grid while its neighbours keep their columns", () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections: wide }) })));
    const cells = [...(host?.querySelectorAll('[data-part="repeat-row"] [data-record-field]') ?? [])];
    expect(cells.map((cell) => cell.getAttribute("data-record-field"))).toEqual(["name", "email", "language"]);
    expect(cells[1]?.getAttribute("data-part")).toBe("console-full-row-field");
    expect(cells[0]?.getAttribute("data-part")).not.toBe("console-full-row-field");
    expect(cells[2]?.getAttribute("data-part")).not.toBe("console-full-row-field");
  });
});
