import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordFieldView } from "../record-form-fields";
import type { RecordFormField } from "../record-form-types";

/** A password of a form shows what was typed on request, and says what is wrong with it to a screen reader. */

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

function draw(field: Partial<RecordFormField>, more: { readonly error?: "required"; readonly value?: string } = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const drawn = { key: "password", kind: "password", label: "Password", ...field } as RecordFormField;
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordFieldView, { field: drawn, value: more.value ?? "", onChange: () => undefined, error: more.error }) })));
  return { box: host.querySelector("input"), buttons: [...host.querySelectorAll("button")] };
}

describe("a password field", () => {
  it("shows what was typed when its button is pressed, and hides it again", () => {
    const { box, buttons } = draw({}, { value: "typed" });
    expect(box?.type).toBe("password");
    act(() => buttons[0]?.click());
    expect(box?.type).toBe("text");
    act(() => buttons[0]?.click());
    expect(box?.type).toBe("password");
  });

  it("ties its hint and what is wrong with it to the box", () => {
    const { box } = draw({ hint: "8 characters or more", required: true }, { error: "required" });
    const said = (box?.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
    expect(box?.getAttribute("aria-invalid")).toBe("true");
    expect(said).toContain("8 characters or more");
    expect(said.replace("8 characters or more", "").trim()).not.toBe("");
  });

  it("tells the password manager that the value is new unless said otherwise", () => {
    expect(draw({}).box?.autocomplete).toBe("new-password");
    act(() => root?.unmount());
    host?.remove();
    expect(draw({ autoComplete: "current-password" } as Partial<RecordFormField>).box?.autocomplete).toBe("current-password");
  });
});
