import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ClientRefusal, RecordForm, SettingsForm, type RecordFormProps } from "../record-form";

/**
 * A section the reader can fold away is a card whose title stands on a header button. It opens
 * open; folded, its fields leave the tab order; and a submit that finds an error inside it opens it
 * again, so an error is never left hidden in a folded section.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no layout, so it has no scrolling either.
  Element.prototype.scrollIntoView = vi.fn();
  // jsdom has no CSS.escape, which the form uses to find a field to focus.
  vi.stubGlobal("CSS", { escape: (value: string) => value });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const sections: RecordFormProps["sections"] = [
  { key: "org", title: "Organisation", foldable: true, columns: 2, fields: [{ key: "name", kind: "text", label: "Name", value: "", required: true }] },
  { key: "mail", title: "Mail", foldable: true, fields: [{ key: "from", kind: "text", label: "From", value: "a@b.c" }] },
  { key: "plain", title: "Plain", fields: [{ key: "note", kind: "text", label: "Note", value: "" }] },
];

function mount(onSubmit?: RecordFormProps["onSubmit"], given: RecordFormProps["sections"] = sections) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Settings", submitLabel: "Save", sections: given, onSubmit }) })));
}

const head = (key: string) => host?.querySelector(`[data-record-section="${key}"] button[aria-expanded]`) as HTMLButtonElement | null;
const bodyOf = (button: HTMLButtonElement) => document.getElementById(button.getAttribute("aria-controls") ?? "") as HTMLElement | null;
/** The controls the Tab key reaches: not disabled, not taken out by a negative tab index, and not inside a hidden ancestor. */
const tabbable = () =>
  [...(host?.querySelectorAll<HTMLElement>("input, button, select, textarea, [tabindex]") ?? [])].filter(
    (one) => !one.hasAttribute("disabled") && one.tabIndex >= 0 && !one.closest("[hidden]") && !one.closest("[inert]"),
  );

async function press(button: Element | null | undefined) {
  await act(async () => (button as HTMLElement).click());
  await act(async () => void (await Promise.resolve()));
}

describe("a foldable section of a RecordForm", () => {
  it("opens open, its title on a header button that controls its body", () => {
    mount();
    const button = head("org");
    expect(button).not.toBeNull();
    expect(button?.textContent).toContain("Organisation");
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    const body = bodyOf(button as HTMLButtonElement);
    expect(body).not.toBeNull();
    expect(body?.hidden).toBe(false);
    expect(body?.querySelector('[data-record-field="name"]')).not.toBeNull();
  });

  it("folds and unfolds by its header button", async () => {
    mount();
    const button = head("org") as HTMLButtonElement;
    await press(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(bodyOf(button)?.hidden).toBe(true);
    await press(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(bodyOf(button)?.hidden).toBe(false);
  });

  it("keeps its fields in the tab order while open and takes them out while folded", async () => {
    mount();
    const input = () => host?.querySelector('[data-record-field="from"] input') as HTMLInputElement;
    expect(tabbable()).toContain(input());
    await press(head("mail"));
    expect(tabbable()).not.toContain(input());
    // The header button itself stays reachable, so the section can be opened again from the keyboard.
    expect(tabbable()).toContain(head("mail"));
    await press(head("mail"));
    expect(tabbable()).toContain(input());
  });

  it("keeps a folded field's value", async () => {
    mount();
    await press(head("mail"));
    await press(head("mail"));
    expect((host?.querySelector('[data-record-field="from"] input') as HTMLInputElement).value).toBe("a@b.c");
  });

  it("opens itself when a submit finds a required field inside it empty, and again on the next attempt", async () => {
    const onSubmit = vi.fn();
    mount(onSubmit);
    const button = head("org") as HTMLButtonElement;
    await press(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    await press(host?.querySelector('button[type="submit"]'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(bodyOf(button)?.hidden).toBe(false);
    // The form's move to the first refused field finds it shown.
    await act(async () => void (await new Promise((done) => requestAnimationFrame(() => done(undefined)))));
    expect(document.activeElement).toBe(host?.querySelector('[data-record-field="name"] input'));
    // Folded again with the error still there, the next submit opens it again.
    await press(button);
    await press(host?.querySelector('button[type="submit"]'));
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  it("opens itself when a refused save names a field inside it", async () => {
    mount(() => Promise.reject(new ClientRefusal([{ field: "from", message: "Not an address" }])), [sections[1] as RecordFormProps["sections"][number]]);
    const button = head("mail") as HTMLButtonElement;
    await press(button);
    await press(host?.querySelector('button[type="submit"]'));
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(bodyOf(button)?.textContent).toContain("Not an address");
  });

  it("leaves a section that does not fold as it was, with no header button", () => {
    mount();
    expect(host?.querySelector('[data-record-section="plain"]')).toBeNull();
    expect(host?.textContent).toContain("Plain");
  });
});

describe("a foldable section of a SettingsForm", () => {
  it("folds by its header button as in a RecordForm", async () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(SettingsForm, { sections: [sections[1] as RecordFormProps["sections"][number]] }) })));
    const button = head("mail") as HTMLButtonElement;
    await press(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(bodyOf(button)?.hidden).toBe(true);
  });
});
