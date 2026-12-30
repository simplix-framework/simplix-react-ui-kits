import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ActionDialog } from "../../page/action-dialog";
import { useActionConfirm } from "../action-confirm";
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
  vi.stubGlobal("CSS", { escape: (text: string) => text });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const sections: RecordFormProps["sections"] = [{ key: "s", fields: [{ key: "name", kind: "text", label: "Name", value: "Kim" }] }];
const ended = () => Object.assign(new Error("All refresh attempts failed"), { code: "REFRESH_FAILED" });
const taken = () => Object.assign(new Error("Taken"), { status: 409 });

function draw(node: ReactElement) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: node })));
}
const settled = async () => {
  for (let turn = 0; turn < 4; turn++) await Promise.resolve();
};
/** Presses the button that reads so: a window draws its own outside the host. */
const press = (label: string) =>
  act(async () => {
    [...document.querySelectorAll("button")].find((button) => button.textContent === label)?.click();
    await settled();
  });

async function submitWith(error: unknown) {
  draw(createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit: () => Promise.reject(error) }));
  await press("Send");
}

/** A command each press of which waits until the test refuses it, as one does whose reads wait for the sign-in. */
function waitingCommand() {
  const sent: ((error: unknown) => void)[] = [];
  return {
    send: () => new Promise<void>((_resolve, reject) => void sent.push(reject)),
    refuse: (at: number, error: unknown) =>
      act(async () => {
        sent[at]?.(error);
        await settled();
      }),
  };
}

describe("a refusal of the ended session", () => {
  it("goes when the reader is signed in again, and leaves the input", async () => {
    await submitWith(ended());
    expect(host?.textContent).toContain("failure.signedOut");
    act(() => dropSignedOutRefusals());
    expect(host?.textContent).not.toContain("failure.signedOut");
    expect(host?.querySelector("input")?.value).toBe("Kim");
  });

  it("is the only one that goes", async () => {
    await submitWith(taken());
    act(() => dropSignedOutRefusals());
    expect(host?.textContent).toContain("Taken");
  });

  it("is not told where the submit fails only once the reader is signed in again, and the form can be sent again", async () => {
    const command = waitingCommand();
    draw(createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit: command.send }));
    await press("Send");
    act(() => dropSignedOutRefusals());
    await command.refuse(0, ended());
    expect(host?.textContent).not.toContain("failure.signedOut");
    expect(host?.querySelector("input")?.value).toBe("Kim");

    // The session that ends after that is told as the first one was.
    await press("Send");
    await command.refuse(1, ended());
    expect(host?.textContent).toContain("failure.signedOut");
  });

  it("is not told where a mutation ends with the reads its onSettled asked for, which waited for the sign-in", async () => {
    let readsIn: () => void = () => undefined;
    const reads = new Promise<void>((done) => (readsIn = done));
    const save = new MutationObserver(new QueryClient(), { mutationFn: () => Promise.reject(ended()), onSettled: () => reads });
    draw(createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit: () => save.mutate() }));
    await press("Send");
    await act(settled);
    expect(host?.textContent).not.toContain("failure.signedOut");
    act(() => dropSignedOutRefusals());
    await act(async () => {
      readsIn();
      await new Promise((done) => setTimeout(done, 0));
    });
    expect(save.getCurrentResult().status).toBe("error");
    expect(host?.textContent).not.toContain("failure.signedOut");
    expect([...(host?.querySelectorAll("button") ?? [])].find((button) => button.textContent === "Send")?.disabled).toBe(false);
  });

  it("hides no other refusal that comes after the sign-in", async () => {
    const command = waitingCommand();
    draw(createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit: command.send }));
    await press("Send");
    act(() => dropSignedOutRefusals());
    await command.refuse(0, taken());
    expect(host?.textContent).toContain("Taken");
  });

  it("leaves a decision and a question the same way, both still open", async () => {
    const decision = waitingCommand();
    draw(createElement(ActionDialog, { open: true, onOpenChange: () => undefined, title: "Decide", submit: { label: "Approve", onSubmit: decision.send } }));
    await press("Approve");
    act(() => dropSignedOutRefusals());
    await decision.refuse(0, ended());
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(document.body.textContent).not.toContain("failure.signedOut");
    act(() => root?.unmount());

    const question = waitingCommand();
    const Ask = () => {
      const { request, dialog } = useActionConfirm<string>({ title: "Resend?", description: "It goes out again.", confirmLabel: "Resend", runningLabel: "Resending", cancelLabel: "Close", onConfirm: question.send });
      return createElement("div", null, createElement("button", { type: "button", onClick: () => request("a") }, "Ask"), dialog);
    };
    draw(createElement(Ask));
    await press("Ask");
    await press("Resend");
    act(() => dropSignedOutRefusals());
    await question.refuse(0, ended());
    expect(document.body.textContent).toContain("It goes out again.");
    expect(document.body.textContent).not.toContain("failure.signedOut");
    // One that stood before the sign-in goes with it.
    await press("Resend");
    await question.refuse(1, ended());
    expect(document.body.textContent).toContain("failure.signedOut");
    act(() => dropSignedOutRefusals());
    expect(document.body.textContent).toContain("It goes out again.");
    expect(document.body.textContent).not.toContain("failure.signedOut");
  });
});
