import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm } from "../../entity/record-form";
import { ActionDialog } from "../action-dialog";
import { CrudPage, useCrudPresentation, type CrudPagePresentation, type CrudPresentation } from "../crud-page";
import type { ConsoleSearch } from "../types";

/**
 * A form that is open while the window crosses a phone's width: it stays the same form, in the place
 * it was opened in, with what was typed and the focus.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;
let phone = false;
const listeners = new Set<() => void>();
const resizeTo = (next: boolean) =>
  act(() => {
    phone = next;
    listeners.forEach((listener) => listener());
  });

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("CSS", { escape: (text: string) => text });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return phone && query.includes("max-width: 767px");
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
});
beforeEach(() => {
  phone = false;
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  listeners.clear();
});

let seen: CrudPresentation | undefined;
function Form() {
  seen = useCrudPresentation();
  return createElement(RecordForm, {
    title: "New card",
    submitLabel: "Save",
    sections: [{ key: "card", title: "Card", fields: [{ key: "name", label: "Name", kind: "text", value: "" }] }],
    onSubmit: () => undefined,
  } as never);
}

/** A record with a command of its own, whose dialog asks for a note. */
let openDialog: ((open: boolean) => void) | undefined;
function Card({ id }: { readonly id: string }) {
  seen = useCrudPresentation();
  const [open, setOpen] = useState(false);
  openDialog = setOpen;
  return createElement("div", null, `Card ${id}`, createElement(ActionDialog, {
    title: "Return the card",
    open,
    onOpenChange: setOpen,
    guardInput: false,
    fields: [{ key: "return", title: "Return", fields: [{ key: "name", label: "Note", kind: "text", value: "" }] }],
    submit: { label: "Return", onSubmit: () => undefined },
  } as never));
}

const SWITCH = { value: "dialog", onChange: () => undefined } as never;
function draw(search: ConsoleSearch, presentation: CrudPagePresentation) {
  const page = createElement(CrudPage, {
    spec: { title: "Cards" },
    search,
    onNavigate: () => undefined,
    presentation,
    presentationSwitch: SWITCH,
    renderList: () => createElement("div", null, "rows"),
    renderDetail: (id) => createElement(Card, { id }),
    renderNew: () => createElement(Form),
    renderEdit: () => createElement(Form),
  });
  if (!root) {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  }
  act(() => root?.render(createElement(UIProvider, { children: page })));
}

const field = () => document.querySelector<HTMLInputElement>('[data-record-field="name"] input')!;
function type(text: string): HTMLInputElement {
  const input = field();
  act(() => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  return input;
}

describe("a form open on a list page while the window crosses a phone's width", () => {
  for (const presentation of ["panel", "drawer", "dialog", "page"] as const) {
    for (const search of [{ mode: "new" }, { id: "7", mode: "edit" }] as const) {
      it(`keeps its place, what was typed and the focus (${presentation}, ${search.mode})`, () => {
        draw(search, presentation);
        const opened = type("Hong");
        for (const narrow of [true, false, true]) {
          resizeTo(narrow);
          expect(field()).toBe(opened);
          expect([opened.value, document.activeElement === opened, seen?.presentation]).toEqual(["Hong", true, presentation]);
          // In a narrow window every place looks the same, and a switch would only drop what was typed.
          expect(seen?.presentationSwitch === undefined).toBe(narrow);
        }
      });
    }
  }

  it("opened on a phone, stays the page when the phone is turned, and offers no switch it does not follow", () => {
    phone = true;
    draw({ mode: "new" }, "dialog");
    const opened = type("Hong");
    resizeTo(false);
    expect(field()).toBe(opened);
    expect([opened.value, seen?.presentation, seen?.presentationSwitch]).toEqual(["Hong", "page", undefined]);
  });

  it("places the next view by the width of its moment", () => {
    draw({ mode: "new" }, "dialog");
    resizeTo(true);
    draw({ id: "7" }, "dialog");
    expect([document.querySelector("[role=dialog]"), host?.textContent?.includes("Card 7")]).toEqual([null, true]);
    draw({ id: "7", mode: "edit" }, "dialog");
    expect(seen?.presentation).toBe("page");
    resizeTo(false);
    expect(seen?.presentation).toBe("page");
    draw({ mode: "new" }, "dialog");
    expect(seen?.presentation).toBe("dialog");
  });
});

describe("a dialog open over a record while the window crosses a phone's width", () => {
  for (const presentation of ["panel", "drawer", "dialog", "page"] as const) {
    it(`stays open with what was typed, and the record takes the window's place once it closes (${presentation})`, () => {
      draw({ id: "7" }, presentation);
      act(() => openDialog?.(true));
      const opened = type("Hong");
      for (const narrow of [true, false, true]) {
        resizeTo(narrow);
        expect(field()).toBe(opened);
        expect([opened.value, seen?.presentation]).toEqual(["Hong", presentation]);
      }
      act(() => openDialog?.(false));
      expect([field(), seen?.presentation]).toEqual([null, "page"]);
    });
  }

  it("leaves a record with no dialog to the window's width", () => {
    draw({ id: "7" }, "dialog");
    resizeTo(true);
    expect(seen?.presentation).toBe("page");
    resizeTo(false);
    expect(seen?.presentation).toBe("dialog");
  });
});

describe("a window that changes its size while a field is typed in", () => {
  it("brings the field back into sight, and leaves a form nobody types in alone", async () => {
    draw({ mode: "new" }, "dialog");
    const scrolled = vi.mocked(Element.prototype.scrollIntoView);
    const frames = () => act(() => new Promise<void>((done) => setTimeout(done, 80)));
    const opened = type("Hong");
    await frames();
    scrolled.mockClear();
    window.dispatchEvent(new Event("resize"));
    await frames();
    expect(scrolled.mock.contexts).toContain(opened);
    act(() => opened.blur());
    scrolled.mockClear();
    window.dispatchEvent(new Event("resize"));
    await frames();
    expect(scrolled.mock.contexts).not.toContain(opened);
  });
});
