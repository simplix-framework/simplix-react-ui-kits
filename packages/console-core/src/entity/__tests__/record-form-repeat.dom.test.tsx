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

describe("a list of single values", () => {
  const draw = (rows: string[], maxRows?: number) => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const list: RecordFormProps["sections"] = [{ key: "s", fields: [{ key: "cards", kind: "repeat", label: "Cards", initialRows: 1, maxRows, rows: rows.map((label) => ({ label })), columns: [{ key: "label", kind: "text", label: "Card label" }] }] }];
    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Cards", submitLabel: "Save", sections: list, onSubmit }) })));
  };
  const onSubmit = vi.fn();
  const cells = () => [...(host?.querySelectorAll<HTMLInputElement>('[data-part="repeat-row"] input') ?? [])];
  const held = () => cells().map((cell) => cell.value);
  const enter = (cell: HTMLInputElement, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init });
    act(() => void cell.dispatchEvent(event));
    return event;
  };
  const paste = (cell: HTMLInputElement, text: string) => {
    const event = Object.assign(new Event("paste", { bubbles: true, cancelable: true }), { clipboardData: { getData: () => text } });
    act(() => void cell.dispatchEvent(event));
    return event;
  };

  it("draws its name over the first row alone, and gives the others theirs for a screen reader", () => {
    draw(["V-1", "V-2"]);
    const labels = [...(host?.querySelectorAll('[data-part="repeat-row"]') ?? [])].map((row) => row.textContent);
    expect(labels[0]).toContain("Card label");
    expect(labels[1]).not.toContain("Card label");
    expect(cells()[1]?.getAttribute("aria-label") ?? cells()[1]?.labels?.[0]?.textContent).toContain("recordForm.rowLabel");
  });

  it("goes on by Enter: to the next row, then to a row it adds, and never sends the form", () => {
    draw(["V-1", "V-2"]);
    expect(enter(cells()[0]!).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(cells()[1]);
    enter(cells()[1]!);
    expect(held()).toEqual(["V-1", "V-2", ""]);
    expect(document.activeElement).toBe(cells()[2]);
    // A last row left empty takes no other under it.
    expect(enter(cells()[2]!).defaultPrevented).toBe(true);
    expect(cells()).toHaveLength(3);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("leaves the Enter that ends a composition alone, and adds nothing past the cap", () => {
    draw(["가"], 1);
    expect(enter(cells()[0]!, { isComposing: true }).defaultPrevented).toBe(false);
    enter(cells()[0]!);
    expect(cells()).toHaveLength(1);
  });

  it("gives each pasted line a row, using the blank ones and keeping the filled", () => {
    draw(["V-1", "", "", "V-9"]);
    expect(paste(cells()[1]!, "V-2\r\n V-3 \n\nV-4\n").defaultPrevented).toBe(true);
    expect(held()).toEqual(["V-1", "V-2", "V-3", "V-4", "V-9"]);
    expect(document.activeElement).toBe(cells()[3]);
  });

  it("leaves a paste of one line to the browser", () => {
    draw([""]);
    expect(paste(cells()[0]!, "V-2\n").defaultPrevented).toBe(false);
  });

  it("says how many pasted lines the cap left out", () => {
    draw([""], 2);
    paste(cells()[0]!, "V-1\nV-2\nV-3");
    expect(held()).toEqual(["V-1", "V-2"]);
    expect(host?.textContent).toContain("recordForm.rowsLeftOut");
  });

  it("puts the caret in an added row, and the focus on the next remove button after a removal", () => {
    draw(["V-1", "V-2"]);
    const add = [...(host?.querySelectorAll("button") ?? [])].find((button) => button.textContent?.includes("recordForm.addRow"));
    act(() => add?.click());
    expect(document.activeElement).toBe(cells()[2]);
    const removes = () => [...(host?.querySelectorAll<HTMLButtonElement>("[data-repeat-remove]") ?? [])];
    act(() => removes()[0]?.click());
    expect(held()).toEqual(["V-2", ""]);
    expect(document.activeElement).toBe(removes()[0]);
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
