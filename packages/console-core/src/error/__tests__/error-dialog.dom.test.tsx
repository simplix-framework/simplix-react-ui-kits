import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { ServerErrorEvent } from "@simplix-react/api";
import { dismissAllErrors, dispatchError, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ErrorDialog, type ErrorDialogProps } from "../error-dialog";

/**
 * The error dialog under a real React root: the product's detail is drawn under the reason of a
 * failure it has something to add to, and is not asked about a failure no server answered.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => {
    dismissAllErrors();
    root?.unmount();
  });
  host?.remove();
  root = undefined;
  host = undefined;
});

function mount(detail?: ErrorDialogProps["detail"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(ErrorDialog, { detail }) })));
}

function fail(event: Partial<ServerErrorEvent>) {
  act(() => dispatchError({ category: "client", message: "The date is full", ...event } as ServerErrorEvent));
}

const dialogText = () => document.body.querySelector('[role="dialog"]')?.textContent ?? "";

describe("the error dialog's detail", () => {
  it("draws what the product adds under the reason", () => {
    mount((event) => (event.errorCode === "DATES" ? "Also full: 3 March, 4 March" : null));
    fail({ errorCode: "DATES", status: 400 });
    expect(dialogText()).toContain("The date is full");
    expect(dialogText()).toContain("Also full: 3 March, 4 March");
  });

  it("draws the reason alone for a failure the product adds nothing to", () => {
    mount((event) => (event.errorCode === "DATES" ? "Also full: 3 March, 4 March" : null));
    fail({ errorCode: "OTHER", status: 400 });
    expect(dialogText()).toContain("The date is full");
    expect(dialogText()).not.toContain("Also full");
  });

  it("words a server that broke itself, and keeps the sentence of one that names its refusal", () => {
    mount();
    const generic = "An internal server error occurred";
    fail({ category: "server", status: 500, message: generic, raw: { status: 500, message: generic, errorDetail: null } });
    expect(dialogText()).not.toContain(generic);
    expect(dialogText()).toContain("error.detail.server");
    act(() => dismissAllErrors());
    fail({ category: "server", status: 500, message: "The mail server refused it", raw: { status: 500, message: "The mail server refused it", errorDetail: { key: "error.mail.refused" } } });
    expect(dialogText()).toContain("The mail server refused it");
  });

  it("words a server out of reach itself, never in the browser's English", () => {
    mount();
    fail({ category: "network", message: "Failed to fetch", raw: new TypeError("Failed to fetch") });
    expect(dialogText()).not.toContain("Failed to fetch");
    expect(dialogText()).toContain("error.detail.network");
  });

  it("asks to look first where a POST met no answer", () => {
    mount();
    const unanswered = (method: string) => Object.assign(new TypeError("Failed to fetch"), { path: "/items", method, timedOut: true });
    fail({ category: "network", message: "Failed to fetch", raw: unanswered("POST") });
    expect(dialogText()).toContain("error.detail.networkSend");
    act(() => dismissAllErrors());
    fail({ category: "network", message: "Failed to fetch", raw: unanswered("PUT") });
    expect(dialogText()).toContain("error.detail.network");
    expect(dialogText()).not.toContain("networkSend");
  });

  it("says a rule once where the server states it both as its message and as the field's reason", () => {
    mount();
    fail({
      category: "validation",
      status: 400,
      message: "Check the date of birth",
      validationErrors: [
        { field: "birthDate", message: "Check the date of birth" },
        { field: "email", message: "Enter an email address" },
      ],
    });
    expect(dialogText().split("Check the date of birth")).toHaveLength(2);
    expect(dialogText()).toContain("Enter an email address");
  });

  it("does not ask the product about a gateway failure", () => {
    const detail = vi.fn(() => "never drawn");
    mount(detail);
    fail({ category: "server", message: "HTTP 502", status: 502 });
    expect(detail).not.toHaveBeenCalled();
    expect(dialogText()).not.toContain("never drawn");
  });

  it("draws the reason with no detail given", () => {
    mount();
    fail({ status: 400 });
    expect(dialogText()).toContain("The date is full");
  });
});
