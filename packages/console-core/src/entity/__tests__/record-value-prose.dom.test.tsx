import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../record-detail";
import { RecordValueView, type RecordValue } from "../record-value";
import { recordProseBlockStyle } from "../record-value.style";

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
  vi.restoreAllMocks();
});

function draw(element: ReturnType<typeof createElement>): HTMLElement {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root?.render(createElement(UIProvider, { children: element }));
  });
  return host;
}

const value = (text: RecordValue, label?: string) => draw(createElement(RecordValueView, { value: text, label }));
const prose = (drawn: HTMLElement) => drawn.querySelector<HTMLElement>('[data-slot="console-record-prose-block"]');

/** Every class on the block and on what it holds: the classes a reader's text is drawn with. */
const classesOf = (element: HTMLElement) => [element, ...element.querySelectorAll<HTMLElement>("*")].map((node) => node.className).join(" ");

const STATUTE = "제1조(목적) 이 법은 개인정보의 처리 및 보호에 관한 사항을 정한다.\n제2조(정의) 이 법에서 사용하는 용어의 뜻은 다음과 같다.\n  1. \"개인정보\"란 살아 있는 개인에 관한 정보로서";

describe("a RecordValue text marked as a prose block", () => {
  it("declares body text that keeps its line breaks, wraps at word boundaries and scrolls inside a bounded height", () => {
    const base = recordProseBlockStyle.base;
    expect(base).toContain("whitespace-pre-wrap");
    expect(base).toContain("break-keep");
    expect(base).toContain("[overflow-wrap:anywhere]");
    expect(base).toContain("font-sans");
    expect(base).toContain("text-(length:--fs-body)");
    expect(base).toContain("overflow-auto");
    expect(base).toContain("max-h-[max(60vh,var(--spacing)*60)]");
    expect(base).toContain("focus-visible:shadow-[var(--focus-halo)]");
    for (const verbatim of ["font-mono", "text-xs", "break-all", "select-all"]) expect(base).not.toContain(verbatim);
  });

  it("draws the text on the surface of the verbatim block, with none of its monospaced, split-anywhere, select-all classes", () => {
    const block = prose(value({ text: STATUTE, block: "prose" }));
    expect(block).not.toBeNull();
    expect(block?.getAttribute("data-part")).toBe("console-notice-box-card");
    expect(block?.getAttribute("data-part-tone")).toBe("quiet");
    const classes = classesOf(block as HTMLElement);
    for (const verbatim of ["font-mono", "break-all", "select-all"]) expect(classes).not.toContain(verbatim);
    expect(block?.querySelector('[data-slot="console-mono-block"]')).toBeNull();
  });

  it("keeps a text with line breaks as one text node and reads no markup in it", () => {
    const text = `${STATUTE}\n<b>강조</b> | 표의 행 |`;
    const block = prose(value({ text, block: "prose" })) as HTMLElement;
    expect(block.childNodes).toHaveLength(1);
    expect(block.firstChild?.nodeType).toBe(Node.TEXT_NODE);
    expect(block.textContent).toBe(text);
    expect(block.querySelector("b")).toBeNull();
  });

  it("names its region after the value's label, and takes the keyboard only while the text overflows", () => {
    const short = prose(value({ text: "제1조(목적)", block: "prose" }, "Full text")) as HTMLElement;
    expect(short.getAttribute("role")).toBe("region");
    expect(short.getAttribute("aria-label")).toBe("Full text");
    expect(short.hasAttribute("tabindex")).toBe(false);
    act(() => root?.unmount());
    host?.remove();

    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(2400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const long = prose(value({ text: STATUTE, block: "prose" }, "Full text")) as HTMLElement;
    expect(long.getAttribute("tabindex")).toBe("0");
  });

  it("draws no region where no label names it", () => {
    const block = prose(value({ text: STATUTE, block: "prose" })) as HTMLElement;
    expect(block.hasAttribute("role")).toBe(false);
    expect(block.hasAttribute("aria-label")).toBe(false);
  });

  it("takes the label of the detail field it stands in", () => {
    const drawn = draw(createElement(RecordDetail, { title: "Source", sections: [{ key: "text", title: "Text", fields: [{ label: "Stored text", value: { text: STATUTE, block: "prose" }, wide: true }] }] }));
    expect(prose(drawn)?.getAttribute("aria-label")).toBe("Stored text");
  });

  it("draws an empty or blank text as the verbatim block draws it: the box, with nothing in it and no empty mark", () => {
    for (const text of ["", "  \n "]) {
      const verbatim = value({ text, block: true });
      const verbatimBox = verbatim.querySelector('[data-part="console-notice-box-card"]');
      expect(verbatimBox?.textContent).toBe(text);
      const verbatimMarkup = verbatim.innerHTML;
      act(() => root?.unmount());
      host?.remove();

      const drawn = value({ text, block: "prose" });
      const block = prose(drawn);
      expect(block?.getAttribute("data-part")).toBe("console-notice-box-card");
      expect(block?.textContent).toBe(text);
      // Neither draws the kit's empty mark in place of the box.
      expect(drawn.children).toHaveLength(1);
      expect(verbatimMarkup).toContain("console-notice-box-card");
      act(() => root?.unmount());
      host?.remove();
    }
  });
});
