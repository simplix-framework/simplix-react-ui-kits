import { act, createElement, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { SiteComboboxControl, type SiteComboboxControlProps } from "../combobox";
import { SiteCountryControl } from "../country-field";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The popover measures and scrolls; the DOM does neither.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const options = [
  { value: "c1", label: "Sejin Pest Control" },
  { value: "c2", label: "Daehan Logistics" },
] as const;

function draw(onValueChange: (value: string | null) => void = () => {}, footer?: string | ((query: string) => ReactNode), invalid = false) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root?.render(createElement(UIProvider, { children: createElement(SiteComboboxControl<string>, { label: "Company", options, value: null, onValueChange, invalid, footer: typeof footer === "string" ? createElement("p", { "data-testid": "footer" }, footer) : footer }) })),
  );
}

function open() {
  const trigger = document.querySelector<HTMLButtonElement>('[role="combobox"]');
  act(() => trigger?.click());
}

const rows = () => [...document.querySelectorAll('[role="option"]')].map((row) => row.textContent);

function type(text: string) {
  const input = document.querySelector<HTMLInputElement>('input[type="search"]');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, text);
    input?.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("SiteComboboxControl", () => {
  it("marks its wrapper as the site's combobox part", () => {
    draw();
    expect(host?.querySelector('[data-part="site-combobox"]')).not.toBeNull();
  });

  it("filters options by the typed query", () => {
    draw();
    open();
    expect(rows()).toHaveLength(2);
    type("Sejin");
    expect(rows()).toEqual(["Sejin Pest Control"]);
  });

  it("renders the footer under the list", () => {
    draw(() => {}, "More results");
    open();
    const footer = document.querySelector('[data-testid="footer"]');
    const list = document.querySelector('[role="listbox"]');
    expect(footer?.textContent).toBe("More results");
    expect(list?.compareDocumentPosition(footer as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("asks a footer what the open list is searched by now, and never by an earlier opening", () => {
    draw(() => {}, (query) => createElement("p", { "data-testid": "footer" }, `[${query}]`));
    const footer = () => document.querySelector('[data-testid="footer"]')?.textContent;
    open();
    expect(footer()).toBe("[]");
    type("Sejin");
    expect(footer()).toBe("[Sejin]");
    type("");
    expect(footer()).toBe("[]");
    type("Dae");
    open();
    expect(footer()).toBeUndefined();
    open();
    expect(footer()).toBe("[]");
  });

  it("reports the picked value", () => {
    const onValueChange = vi.fn();
    draw(onValueChange);
    open();
    const row = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((one) => one.textContent === "Daehan Logistics");
    act(() => row?.click());
    expect(onValueChange).toHaveBeenCalledWith("c2");
  });

  it("takes its accessible name from the label", () => {
    draw();
    const trigger = document.querySelector<HTMLElement>('[role="combobox"]');
    const named = trigger?.getAttribute("aria-labelledby");
    expect(named).toBeTruthy();
    expect(document.getElementById(named ?? "")?.textContent).toBe("Company");
  });

  it("tells assistive technology while its value is refused, and not otherwise", () => {
    draw(() => {}, undefined, true);
    expect(document.querySelector('[role="combobox"]')?.getAttribute("aria-invalid")).toBe("true");
    act(() => root?.unmount());
    host?.remove();
    draw();
    expect(document.querySelector('[role="combobox"]')?.hasAttribute("aria-invalid")).toBe(false);
  });
});

const COUNTRIES = [
  { value: "GH", label: "가나", keywords: ["Ghana", "GH"] },
  { value: "JP", label: "일본", keywords: ["Japan", "JP"] },
  { value: "KR", label: "대한민국", keywords: ["South Korea", "KR"] },
];

function drawCountries(props: Partial<SiteComboboxControlProps<string>> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root?.render(createElement(UIProvider, { children: createElement(SiteComboboxControl<string>, { label: "Country", options: COUNTRIES, value: null, onValueChange: () => {}, lead: ["KR"], ...props }) })),
  );
}
const search = () => document.querySelector<HTMLInputElement>('input[type="search"]');
const press = (key: string) => act(() => void search()?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));

describe("the list of a SiteComboboxControl", () => {
  it("opens in the popover the kit draws, with the focus in its search box", () => {
    drawCountries();
    open();
    const menu = document.querySelector('[data-part="site-combobox-menu"]');
    expect(menu?.getAttribute("data-slot")).toBe("popover-content");
    expect(menu?.contains(search())).toBe(true);
    expect(document.activeElement).toBe(search());
  });

  it("offers the options of `lead` first and set apart, and chooses none of them", () => {
    drawCountries();
    open();
    expect(rows()).toEqual(["대한민국", "가나", "일본"]);
    expect(document.querySelector('[data-slot="site-combobox-lead-end"]')?.closest('[role="option"]')?.textContent).toBe("대한민국");
    expect(document.querySelectorAll('[role="option"][aria-selected="true"]')).toHaveLength(0);
  });

  it("draws what the application's search answers, and the empty message where it answers nothing", () => {
    drawCountries({ search: (query) => (query === "한국" ? ["KR", "JP"] : []), emptyMessage: "None" });
    open();
    type("한국");
    expect(rows()).toEqual(["대한민국", "일본"]);
    type("가나");
    expect(rows()).toEqual([]);
    expect(document.querySelector('[data-part="site-combobox-menu"]')?.textContent).toContain("None");
  });

  it("hands a country list's search the countries it draws", () => {
    const countries = [{ code: "JP", localName: "일본" }, { code: "KR", localName: "대한민국" }];
    const find = vi.fn(() => ["KR"]);
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(SiteCountryControl, { label: "Nationality", countries, value: null, onValueChange: () => {}, search: find }) })));
    open();
    type("한국");
    expect(find).toHaveBeenLastCalledWith("한국", countries);
    expect(rows()).toEqual(["대한민국"]);
  });

  it("finds an option by its keywords, and reports it by the keyboard", () => {
    const onValueChange = vi.fn();
    drawCountries({ onValueChange });
    open();
    type("jp");
    expect(rows()).toEqual(["일본"]);
    expect(document.querySelector('[data-slot="site-combobox-lead-end"]')).toBeNull();
    press("Enter");
    expect(onValueChange).toHaveBeenCalledWith("JP");
  });

  it("opens whole again after a pick and after a search that was left", () => {
    drawCountries();
    open();
    type("gh");
    press("Enter");
    open();
    expect(rows()).toHaveLength(3);
    type("gh");
    act(() => void search()?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    open();
    expect(search()?.value).toBe("");
    expect(rows()).toHaveLength(3);
  });

  it("says that the options are being read, not that none was found", () => {
    drawCountries({ options: [], loading: true, emptyMessage: "No country" });
    open();
    expect(document.querySelector('[role="listbox"]')?.textContent).not.toContain("No country");
  });
});

describe("an open list closed from outside it (a phone's back)", () => {
  /** Draws the control as a screen that keeps what `onOpenChange` says. */
  function held() {
    const heard: boolean[] = [];
    let close: () => void = () => {};
    function Screen() {
      const [listOpen, setListOpen] = useState(false);
      close = () => setListOpen(false);
      return createElement(SiteComboboxControl<string>, {
        label: "Company",
        options,
        value: null,
        onValueChange: () => {},
        open: listOpen,
        onOpenChange: (next) => {
          heard.push(next);
          setListOpen(next);
        },
      });
    }
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(Screen) })));
    return { heard, close: () => act(() => close()) };
  }

  it("closes, and opens again at the next press", () => {
    const { heard, close } = held();
    open();
    expect(rows()).toHaveLength(2);
    close();
    expect(rows()).toHaveLength(0);
    open();
    expect(rows()).toHaveLength(2);
    expect(heard).toEqual([true, false, true]);
  });

  it("tells of a list a pick closed", () => {
    const { heard } = held();
    open();
    act(() => document.querySelector<HTMLElement>('[role="option"]')?.click());
    expect(rows()).toHaveLength(0);
    expect(heard).toEqual([true, false]);
  });
});
