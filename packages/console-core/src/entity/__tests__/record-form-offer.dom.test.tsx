import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordFieldView } from "../record-form-fields";
import type { RecordFormField } from "../record-form-types";

/**
 * A text field can carry a value the form already knows, which the reader takes with one press
 * rather than looking it up and typing it.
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

function draw(field: RecordFormField, onChange: (value: unknown) => void) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordFieldView, { field, value: "", onChange }) })));
  return [...(host?.querySelectorAll("button") ?? [])];
}

describe("a text field that offers a value", () => {
  const range = { key: "ipRange", kind: "text", label: "Address", offer: { label: "Use my address", value: "203.0.113.10" } } as RecordFormField;

  it("writes the offered value when its button is pressed", () => {
    const onChange = vi.fn();
    const [button] = draw(range, onChange).filter((one) => one.textContent === "Use my address");
    expect(button).toBeDefined();
    act(() => button?.click());
    expect(onChange).toHaveBeenCalledWith("203.0.113.10");
  });

  it("draws no button for a field that offers nothing", () => {
    expect(draw({ key: "ipRange", kind: "text", label: "Address" } as RecordFormField, vi.fn())).toHaveLength(0);
  });

  it("offers nothing to press while the field takes no input", () => {
    const onChange = vi.fn();
    const [button] = draw({ ...range, disabled: "The address is fixed." } as RecordFormField, onChange);
    act(() => button?.click());
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("a password field that offers a value", () => {
  it("writes a value the screen generates when its button is pressed, once the lookup answers", async () => {
    const onChange = vi.fn();
    const key = { key: "encryptionKey", kind: "password", label: "Key", offer: { label: "New key", value: () => Promise.resolve("generated-key") } } as RecordFormField;
    const [button] = draw(key, onChange).filter((one) => one.textContent === "New key");
    expect(button).toBeDefined();
    await act(async () => {
      button?.click();
      await Promise.resolve();
    });
    expect(onChange).toHaveBeenCalledWith("generated-key");
    expect(host?.querySelector("input")?.getAttribute("type")).toBe("password");
  });

  it("draws no offer on a password field that names none", () => {
    expect(draw({ key: "secret", kind: "password", label: "Secret" } as RecordFormField, vi.fn()).filter((one) => one.textContent === "New key")).toHaveLength(0);
  });
});
