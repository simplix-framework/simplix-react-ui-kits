import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * The fields the kit draws itself (a one-time code, a month, an amount with its unit, a choice drawn as
 * cards) tie their hint and their refusal to their control as every field of the framework does.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const HINT = "Read by every visitor";
const REFUSED = "Not accepted";
const options = [{ value: "a", label: "A", description: "The first" }, { value: "b", label: "B" }];
const units = { key: "unit", value: "KG", options: [{ value: "KG", label: "kg", min: 0, max: 10 }, { value: "G", label: "g", min: 0, max: 900 }] };

const fields: RecordFormProps["sections"][number]["fields"] = [
  { key: "code", kind: "otp", label: "Code", length: 6, hint: HINT },
  { key: "month", kind: "month", label: "Month", hint: HINT },
  { key: "weight", kind: "number", label: "Weight", units, hint: HINT },
  { key: "choice", kind: "radio", cards: true, label: "Choice", options, hint: HINT },
];

function mount(refused?: string) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const fieldErrors = refused ? () => Object.fromEntries(fields.map((field) => [field.key, refused])) : undefined;
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: [{ key: "s", title: "S", fields }], fieldErrors }) })));
}

/** What the control of a field is described by, as a reader hears it. */
const said = (key: string, control: string): (string | null | undefined)[] =>
  (host?.querySelector(`[data-record-field="${key}"] ${control}`)?.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent);

const controls: [key: string, control: string][] = [
  ["code", '[role="group"]:has(input)'],
  ["month", "button"],
  ["weight", "input"],
  ["choice", '[role="radiogroup"]'],
];

describe("a field the kit draws itself", () => {
  it.each(controls)("describes %s by its hint", (key, control) => {
    mount();
    expect(said(key, control)).toEqual([HINT]);
  });

  it.each(controls)("says why %s is refused before its hint", (key, control) => {
    mount(REFUSED);
    expect(said(key, control)).toEqual([REFUSED, HINT]);
  });
});
