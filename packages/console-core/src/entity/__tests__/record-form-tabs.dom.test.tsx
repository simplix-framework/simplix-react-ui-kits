import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { fieldTabs, RecordForm, sectionTab, type RecordFormProps, type RecordFormTab } from "../record-form";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom runs no frames and lays nothing out: the frame that moves the focus runs at once.
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const tabs: readonly RecordFormTab[] = [
  { key: "course", label: "Course" },
  { key: "exam", label: "Exam" },
];

const sections: RecordFormProps["sections"] = [
  { key: "basic", title: "Basic", fields: [{ key: "name", kind: "text", label: "Name", value: "Safety" }] },
  { key: "pass", title: "Pass mark", tab: "exam", fields: [{ key: "mark", kind: "text", label: "Mark", required: true, value: "" }] },
  { key: "notes", title: "Notes", tab: "missing", fields: [{ key: "note", kind: "text", label: "Note", value: "" }] },
];

async function mount(props: Partial<RecordFormProps> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Course", submitLabel: "Save", sections, tabs, ...props }) }));
    await Promise.resolve();
  });
  return host;
}

const drawn = (form: HTMLElement) => [...form.querySelectorAll("[data-record-field]")].map((one) => one.getAttribute("data-record-field"));
const tabNamed = (form: HTMLElement, label: string) => [...form.querySelectorAll<HTMLElement>('[role="tab"]')].find((one) => one.textContent?.includes(label));

/** A tab's name without the count of its required fields left, drawn for the eye and the ear. */
function tabLabel(tab: HTMLElement): string {
  const label = tab.cloneNode(true) as HTMLElement;
  for (const mark of label.querySelectorAll("[data-tab-lacking], .sr-only")) mark.remove();
  return label.textContent ?? "";
}

async function press(tab: HTMLElement | undefined) {
  await act(async () => {
    // Radix opens a tab on the primary button's press.
    tab?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    await Promise.resolve();
  });
}

describe("a tabbed RecordForm", () => {
  it("draws a strip of its tabs and the sections of the first one", async () => {
    const form = await mount();
    expect([...form.querySelectorAll<HTMLElement>('[role="tab"]')].map(tabLabel)).toEqual(["Course", "Exam"]);
    // A section that names no tab, or one the form does not declare, stands on the first tab.
    expect(drawn(form)).toEqual(["name", "note"]);
  });

  it("draws the sections of the tab pressed and keeps what was typed on the tab left", async () => {
    const form = await mount();
    const name = form.querySelector<HTMLInputElement>('[data-record-field="name"] input');
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      set?.call(name, "Forklift");
      name?.dispatchEvent(new Event("input", { bubbles: true }));
      await Promise.resolve();
    });
    await press(tabNamed(form, "Exam"));
    expect(drawn(form)).toEqual(["mark"]);
    await press(tabNamed(form, "Course"));
    expect(form.querySelector<HTMLInputElement>('[data-record-field="name"] input')?.value).toBe("Forklift");
  });

  it("opens the tab of the first missing field at a submit, marks it, and sends nothing", async () => {
    const onSubmit = vi.fn();
    const form = await mount({ onSubmit });
    await act(async () => {
      form.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(drawn(form)).toEqual(["mark"]);
    // The unanswered field now shows its error: the tab's one count turns to the danger's tone and counts it once.
    const mark = tabNamed(form, "Exam")?.querySelector<HTMLElement>("[data-tab-lacking]");
    expect(mark?.textContent).toBe("1");
    expect(mark?.getAttribute("data-tone")).toBe("danger");
    expect(tabNamed(form, "Exam")?.querySelectorAll("[data-tab-lacking], [data-tab-missing]")).toHaveLength(1);
    expect(tabNamed(form, "Course")?.querySelector("[data-tab-lacking], [data-tab-missing]")).toBeNull();
  });

  it("counts on a tab once each field that is unanswered or shows an error", async () => {
    const onSubmit = vi.fn();
    const form = await mount({
      onSubmit,
      sections: [
        { key: "basic", title: "Basic", fields: [{ key: "name", kind: "text", label: "Name", value: "Safety" }] },
        {
          key: "pass",
          title: "Pass mark",
          tab: "exam",
          fields: [
            { key: "mark", kind: "text", label: "Mark", required: true, value: "" },
            { key: "contact", kind: "email", label: "Contact", value: "not-an-address" },
          ],
        },
      ],
      // The page's own format check, as a screen checks an email address before the save.
      fieldErrors: (values) => ({ contact: values.contact === "not-an-address" ? "Enter an email address" : undefined }),
    });
    const mark = () => tabNamed(form, "Exam")?.querySelector<HTMLElement>("[data-tab-lacking]");
    // The page's check marks the address at once: the unanswered field and the address, in the danger's tone.
    expect(mark()?.textContent).toBe("2");
    expect(mark()?.getAttribute("data-tone")).toBe("danger");
    // A submit marks the unanswered field with an error too, and it is still counted once.
    await act(async () => {
      form.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(mark()?.textContent).toBe("2");
    expect(mark()?.getAttribute("data-tone")).toBe("danger");
  });

  it("counts on each tab the required fields left there in the warning's tone, and names the count for a screen reader", async () => {
    const form = await mount();
    const lacking = (label: string) => tabNamed(form, label)?.querySelector("[data-tab-lacking]")?.textContent;
    expect(lacking("Course")).toBeUndefined();
    expect(lacking("Exam")).toBe("1");
    expect(tabNamed(form, "Exam")?.querySelector(".sr-only")?.textContent).toBe(", recordForm.tabLacking");
    await press(tabNamed(form, "Exam"));
    const mark = form.querySelector<HTMLInputElement>('[data-record-field="mark"] input');
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      set?.call(mark, "80");
      mark?.dispatchEvent(new Event("input", { bubbles: true }));
      await Promise.resolve();
    });
    expect(lacking("Exam")).toBeUndefined();
  });

  it("opens at the tab of the field it is sent to", async () => {
    const form = await mount({ openAt: "mark" });
    expect(drawn(form)).toEqual(["mark"]);
  });

  it("draws no strip for a single tab", async () => {
    const form = await mount({ tabs: [tabs[0]!] });
    expect(form.querySelector('[role="tab"]')).toBeNull();
    expect(drawn(form)).toEqual(["name", "mark", "note"]);
  });
});

describe("the tab of a section and of a field", () => {
  it("is the tab the section names, else the first", () => {
    expect(sectionTab(sections[1]!, tabs)).toBe("exam");
    expect(sectionTab(sections[2]!, tabs)).toBe("course");
    expect(fieldTabs(sections, tabs)).toEqual({ name: "course", mark: "exam", note: "course" });
  });
});
