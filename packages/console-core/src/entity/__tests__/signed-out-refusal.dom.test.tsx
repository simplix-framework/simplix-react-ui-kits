import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import { dropSignedOutRefusals } from "../submit-refusal";

/**
 * A form that stands under a sign-in of its own (a window over the screen): the refusal that asked to
 * sign in is over with that sign-in, while what the server refused of the input is not.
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

const sections: RecordFormProps["sections"] = [{ key: "s", fields: [{ key: "name", kind: "text", label: "Name", value: "Kim" }] }];

async function submitWith(error: unknown) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit: () => Promise.reject(error) }) })));
  await act(async () => {
    [...(host?.querySelectorAll("button") ?? [])].find((button) => button.textContent === "Send")?.click();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("a refusal of the ended session", () => {
  it("goes when the reader is signed in again, and leaves the input", async () => {
    await submitWith(Object.assign(new Error("All refresh attempts failed"), { code: "REFRESH_FAILED" }));
    expect(host?.textContent).toContain("failure.signedOut");
    act(() => dropSignedOutRefusals());
    expect(host?.textContent).not.toContain("failure.signedOut");
    expect(host?.querySelector("input")?.value).toBe("Kim");
  });

  it("is the only one that goes", async () => {
    await submitWith(Object.assign(new Error("Taken"), { status: 409 }));
    act(() => dropSignedOutRefusals());
    expect(host?.textContent).toContain("Taken");
  });
});
