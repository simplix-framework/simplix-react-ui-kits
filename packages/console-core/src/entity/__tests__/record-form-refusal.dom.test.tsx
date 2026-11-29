import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ClientRefusal, RecordForm, refusalTitleKey } from "../record-form";

/**
 * A refused save is told in a banner at the top of the form, headed by who refused it: the page's
 * own check before any request, or the server. The banner takes the focus when it appears, so a
 * refusal above the fold of a long form is read and not missed.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no layout, so it has no scrolling either.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const sections = [{ key: "s", title: "S", fields: [{ key: "name", kind: "text" as const, label: "Name", value: "Ada" }] }];

function mount(onSubmit: () => Promise<unknown>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit }) })));
}

const banner = () => host?.querySelector("[data-record-refusal]") as HTMLElement | null;

async function submit() {
  await act(async () => (host?.querySelector('button[type="submit"]') as HTMLButtonElement).click());
  await act(async () => void (await Promise.resolve()));
}

describe("a RecordForm whose save was refused", () => {
  it("heads a refusal of the page's own check as a check, and moves the focus to the banner", async () => {
    mount(() => Promise.reject(new ClientRefusal([{ field: "name", message: "Too short" }])));
    await submit();
    expect(banner()?.textContent).toContain("recordForm.refusedCheck");
    expect(banner()?.textContent).not.toContain("recordForm.refused\u0000");
    // The banner inside is the one alert: a host with the role too would have the refusal read twice.
    expect(banner()?.getAttribute("role")).toBeNull();
    expect(banner()?.querySelectorAll('[role="alert"]').length).toBe(1);
    expect(document.activeElement).toBe(banner());
  });

  it("heads a refusal the server answered as the server's, and moves the focus the same way", async () => {
    mount(() => Promise.reject(new Error("The bucket does not exist")));
    await submit();
    // No field was named, so the heading does not send the reader to a marked field.
    expect(banner()?.textContent).toContain("recordForm.refusedWhole");
    expect(banner()?.textContent).not.toContain("recordForm.refusedCheck");
    expect(banner()?.textContent).toContain("The bucket does not exist");
    expect(document.activeElement).toBe(banner());
  });

  it("heads a refusal that names a field as one to change what is marked", () => {
    expect(refusalTitleKey({ source: "server", message: undefined, fields: { name: "Too long" }, labels: {}, paths: {} })).toBe("recordForm.refused");
    expect(refusalTitleKey({ source: "server", message: "No such bucket", fields: {}, labels: {}, paths: {} })).toBe("recordForm.refusedWhole");
    expect(refusalTitleKey({ source: "client", message: undefined, fields: {}, labels: {}, paths: {} })).toBe("recordForm.refusedCheck");
  });

  it("draws no banner while nothing was refused", async () => {
    mount(() => Promise.resolve());
    await submit();
    expect(banner()).toBeNull();
  });
});
