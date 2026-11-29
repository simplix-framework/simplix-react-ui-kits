import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * What a screen writes into a form after a read: applied once per key, over the values as they
 * stand when it lands, so it does not undo what the reader typed in the meantime elsewhere.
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
      { key: "name", kind: "text", label: "Name" },
      { key: "email", kind: "email", label: "Email" },
    ],
  },
];

function draw(props: Partial<RecordFormProps>) {
  if (!host) {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  }
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Person", submitLabel: "Save", sections, ...props }) })));
}

const input = (key: string) => host?.querySelector<HTMLInputElement>(`[data-record-field="${key}"] input`);

function type(key: string, text: string) {
  const el = input(key);
  if (!el) throw new Error(`no input ${key}`);
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("values a screen writes into a RecordForm", () => {
  it("are applied over the values as they stand, keeping what the reader typed elsewhere", () => {
    draw({});
    type("email", "typed@x.com");
    draw({ written: { key: "v1", values: () => ({ name: "Kim" }) } });
    expect(input("name")?.value).toBe("Kim");
    expect(input("email")?.value).toBe("typed@x.com");
  });

  it("hands the write the values of that moment", () => {
    const values = vi.fn((current: Readonly<Record<string, unknown>>) => ({ name: `${String(current.email ?? "")}!` }));
    draw({});
    type("email", "a@x.com");
    draw({ written: { key: "v1", values } });
    expect(input("name")?.value).toBe("a@x.com!");
  });

  it("is applied once per key, so a later edit is not written over", () => {
    const written = { key: "v1", values: () => ({ name: "Kim" }) };
    draw({ written });
    type("name", "Kim Lee");
    draw({ written: { ...written } });
    expect(input("name")?.value).toBe("Kim Lee");
    draw({ written: { key: "v2", values: () => ({ name: "Park" }) } });
    expect(input("name")?.value).toBe("Park");
  });

  it("writes nothing where the screen answers nothing", () => {
    draw({});
    type("name", "Kim");
    draw({ written: { key: "v1", values: () => undefined } });
    expect(input("name")?.value).toBe("Kim");
  });
});
