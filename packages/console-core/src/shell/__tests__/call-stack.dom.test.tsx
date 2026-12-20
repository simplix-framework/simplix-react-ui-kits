import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ConsoleCallStack, type ConsoleCall, type ConsoleCallStackProps } from "../call-stack";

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

function draw(props: Omit<ConsoleCallStackProps, "label">) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleCallStack, { label: "Calls", ...props }) })));
  return host;
}

const button = (within: Element, name: string) => [...within.querySelectorAll("button")].find((one) => (one.textContent ?? "").trim() === name || one.getAttribute("aria-label") === name);

const waiting = (over: Partial<ConsoleCall> = {}): ConsoleCall => ({ key: "c1", kind: "Staff call", title: "Lobby kiosk 1", place: "Main gate", since: "Called at 09:57", answer: { label: "Respond", onClick: () => undefined }, ...over });

describe("ConsoleCallStack", () => {
  it("draws its controls in the head before the dismiss control, and the head as before without them", () => {
    const withControls = draw({ calls: [waiting({ controls: createElement("button", { type: "button" }, "x"), dismiss: { label: "Close", onClick: () => undefined } })] });
    const head = withControls.querySelector("[role=article] > div") as Element;
    const buttons = [...head.querySelectorAll("button")];
    expect(buttons.map((one) => one.textContent || one.getAttribute("aria-label"))).toEqual(["x", "Close"]);
    act(() => root?.unmount());
    host?.remove();
    const plain = draw({ calls: [waiting({ dismiss: { label: "Close", onClick: () => undefined } })] });
    expect([...(plain.querySelector("[role=article] > div") as Element).querySelectorAll("button")].map((one) => one.getAttribute("aria-label"))).toEqual(["Close"]);
    act(() => root?.unmount());
    host?.remove();
    expect(draw({ calls: [waiting()] }).querySelector("[role=article] > div > span:last-child")?.textContent).toBe("Staff call");
  });

  it("draws nothing with no call and no foot", () => {
    expect(draw({ calls: [] }).querySelector("[role=region]")).toBeNull();
  });

  it("draws a waiting call with who calls, where, since when and the answering press", () => {
    const onClick = vi.fn();
    const drawn = draw({ calls: [waiting({ answer: { label: "Respond", onClick } })] });
    const card = drawn.querySelector('[role=article][aria-label="Lobby kiosk 1"]');
    expect(card?.getAttribute("data-tone")).toBe("warning");
    expect(card?.textContent).toContain("Staff call");
    expect(card?.textContent).toContain("Main gate");
    expect(card?.textContent).toContain("Called at 09:57");
    act(() => button(card as Element, "Respond")?.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("says who answers once the call has its answer, with no answering press", () => {
    const drawn = draw({ calls: [waiting({ answer: undefined, answered: "Song is responding" })] });
    const card = drawn.querySelector("[role=article]");
    expect(card?.getAttribute("data-tone")).toBe("success");
    expect(card?.querySelector("[role=status]")?.textContent).toBe("Song is responding");
    expect(button(card as Element, "Respond")).toBeUndefined();
  });

  it("shows the count as a badge and puts the card away through its own control", () => {
    const onDismiss = vi.fn();
    const drawn = draw({ calls: [waiting({ badge: "Called 2 times", dismiss: { label: "Dismiss alert", onClick: onDismiss } })] });
    expect(drawn.textContent).toContain("Called 2 times");
    act(() => button(drawn, "Dismiss alert")?.click());
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("keeps the calls in the order given", () => {
    const drawn = draw({ calls: [waiting({ key: "a", title: "First" }), waiting({ key: "b", title: "Second" })] });
    expect([...drawn.querySelectorAll("[role=article]")].map((one) => one.getAttribute("aria-label"))).toEqual(["First", "Second"]);
  });

  it("draws the foot alone, with its press", () => {
    const onClick = vi.fn();
    const drawn = draw({ calls: [], foot: { text: "Alert sound is off.", action: { label: "Allow sound", onClick } } });
    expect(drawn.querySelector("[role=article]")).toBeNull();
    expect(drawn.querySelector("[role=status]")?.textContent).toContain("Alert sound is off.");
    act(() => button(drawn, "Allow sound")?.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("stands clear of the menu's search when told to, and reaches the foot otherwise", () => {
    const lifted = draw({ calls: [waiting()], clears: "menuSearch" });
    expect(lifted.querySelector("[role=region]")?.getAttribute("data-clears")).toBe("menuSearch");
    const overBoth = draw({ calls: [waiting()], clears: "menuSearchAndServices" });
    expect(overBoth.querySelector("[role=region]")?.getAttribute("data-clears")).toBe("menuSearchAndServices");
    const plain = draw({ calls: [waiting()] });
    expect(plain.querySelector("[role=region]")?.getAttribute("data-clears")).toBe("none");
  });
});
