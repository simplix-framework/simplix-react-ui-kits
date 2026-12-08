import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, TooltipProvider, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { BookOpenIcon, Undo2Icon } from "lucide-react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { DetailPresentationSwitch } from "../../page/detail-presentation-switch";
import { RecordVerbButton, type RecordVerb } from "../record-blocks";
import { RecordForm } from "../record-form";

/**
 * A record verb's `icon` and `iconOnly`: the icon before the label, or the icon alone in the kit's
 * icon-button form (the record head's presentation controls: outline, icon-sm, the label as its
 * name and tooltip). A disabled icon-only verb still says why. A verb without either is unchanged.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

const router: RouterAdapter = {
  navigate: () => undefined,
  getSearchParams: () => new URLSearchParams(),
  setSearchParams: () => undefined,
  useCurrentPath: () => "/policy",
  useBlocker: () => undefined,
};

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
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

function mount(node: ReactNode) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: node }) })));
}

const verb = (more: Partial<RecordVerb> = {}) => createElement(RecordVerbButton, { verb: { label: "View sources", onClick: () => undefined, ...more } });
const onlyButton = () => host?.querySelector("button") as HTMLButtonElement;

/** The text a sighted reader sees: everything but the visually hidden spans. */
function visibleText(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll(".sr-only").forEach((hidden) => hidden.remove());
  return copy.textContent?.trim() ?? "";
}

/** The accessible name the way a screen reader takes it here: aria-label, else the text inside. */
function nameOf(element: Element): string {
  return element.getAttribute("aria-label") ?? element.textContent?.trim() ?? "";
}

describe("a verb with an icon", () => {
  it("draws the icon before the label, in the verb's own size", () => {
    mount(verb({ icon: createElement(BookOpenIcon) }));
    const button = onlyButton();
    const glyph = button.querySelector("svg");
    expect(glyph).not.toBeNull();
    expect(button.firstElementChild).toBe(glyph);
    expect(visibleText(button)).toBe("View sources");
    expect(button.getAttribute("data-size")).toBe("sm");
    expect(button.getAttribute("data-variant")).toBe("outline");
  });
});

describe("a verb drawn icon-only", () => {
  it("has no visible text, is named by its label and takes the record head's icon-button attributes", () => {
    // The record head draws its switch inside the console's providers, which hold the tooltips.
    mount(
      createElement(TooltipProvider, null, [
        createElement("div", { key: "verb", "data-testid": "verb" }, verb({ icon: createElement(BookOpenIcon), iconOnly: true })),
        createElement("div", { key: "reference", "data-testid": "reference" }, createElement(DetailPresentationSwitch, { value: "drawer", onChange: () => undefined, remember: false, onRememberChange: () => undefined })),
      ]),
    );
    const button = host?.querySelector('[data-testid="verb"] button') as HTMLButtonElement;
    const reference = host?.querySelector('[data-testid="reference"] button') as HTMLButtonElement;
    expect(button.querySelector("svg")).not.toBeNull();
    expect(visibleText(button)).toBe("");
    expect(nameOf(button)).toBe("View sources");
    for (const attribute of ["data-slot", "data-variant", "data-size"]) {
      expect(button.getAttribute(attribute), attribute).toBe(reference.getAttribute(attribute));
    }
  });

  it("shows its label as a tooltip", async () => {
    mount(verb({ icon: createElement(BookOpenIcon), iconOnly: true }));
    await act(async () => onlyButton().focus());
    const tip = document.querySelector('[role="tooltip"]');
    expect(tip?.textContent).toContain("View sources");
  });

  it("keeps a destructive verb's tone", () => {
    mount(verb({ icon: createElement(Undo2Icon), iconOnly: true, kind: "danger" }));
    expect(onlyButton().getAttribute("data-variant")).toBe("destructive");
    expect(onlyButton().getAttribute("data-size")).toBe("icon-sm");
  });

  it("still exposes a disabled verb's reason, beside its name", async () => {
    mount(verb({ icon: createElement(Undo2Icon), iconOnly: true, label: "Reset", disabled: "Nothing changed" }));
    const button = onlyButton();
    expect(button.disabled).toBe(true);
    expect(nameOf(button)).toBe("Reset");
    const wrapper = button.parentElement as HTMLElement;
    expect(wrapper.getAttribute("aria-description")).toBe("Nothing changed");
    await act(async () => wrapper.focus());
    const tip = document.querySelector('[role="tooltip"]');
    expect(tip?.textContent).toContain("Reset");
    expect(tip?.textContent).toContain("Nothing changed");
  });

  it("keeps its name while its work runs", () => {
    mount(verb({ icon: createElement(Undo2Icon), iconOnly: true, label: "Reset", pending: "Resetting" }));
    expect(onlyButton().getAttribute("aria-busy")).toBe("true");
    expect(onlyButton().getAttribute("aria-label")).toBe("Reset");
  });

  it("is honoured where a form draws its verbs: a section's action and the footer's actions", () => {
    mount(
      createElement(RecordForm, {
        title: "Policy",
        submitLabel: "Save",
        sections: [{ key: "s", title: "Section", fields: [{ key: "x", kind: "text", label: "X", value: "" }], action: { label: "View sources", icon: createElement(BookOpenIcon), iconOnly: true } }],
        actions: [{ label: "Reset", icon: createElement(Undo2Icon), iconOnly: true }],
      }),
    );
    const iconOnly = [...(host?.querySelectorAll('button[data-size="icon-sm"]') ?? [])].filter((one) => one.querySelector("svg"));
    expect(iconOnly.map(nameOf)).toEqual(["View sources", "Reset"]);
    expect(iconOnly.map(visibleText)).toEqual(["", ""]);
  });
});

describe("a verb with neither", () => {
  it("is drawn as before: the label alone, no glyph, no tooltip on an enabled verb", () => {
    mount(verb());
    const button = onlyButton();
    expect(button.querySelector("svg")).toBeNull();
    expect(button.textContent).toBe("View sources");
    expect(button.getAttribute("aria-label")).toBeNull();
    expect(button.getAttribute("data-size")).toBe("sm");
    expect(button.getAttribute("data-variant")).toBe("outline");
  });
});
