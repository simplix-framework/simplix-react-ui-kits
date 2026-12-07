import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../record-detail";
import { RecordValueView } from "../record-value";
import { recordMarkdownBlockStyle } from "../record-markdown.style";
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

const markdown = (text: string, label?: string) => {
  const drawn = draw(createElement(RecordValueView, { value: { text, block: "markdown" }, label }));
  const block = drawn.querySelector<HTMLElement>('[data-slot="console-record-markdown-block"]');
  expect(block).not.toBeNull();
  return block as HTMLElement;
};

/** A standard of the shape the mode is for: headings, a lead paragraph, a nested list, a wide table. */
const STANDARD = [
  "# 개인정보 관리 기준",
  "",
  "시스템이 개인정보를 **수집, 저장, 표시, 보존, 파기**할 때 지키는 규칙을 정한다. 원문은 `sources/` 폴더에 보관한다.",
  "",
  "## 1. 근거 법령",
  "",
  "- 국내 법률",
  "  - 개인정보 보호법",
  "  - 민법 *제766조*",
  "- EU 규정",
  "",
  "| 구분 | 법령 | 버전 | 원문 파일 |",
  "| --- | --- | --- | --- |",
  "| 국내 법률 | 개인정보 보호법 | 법률 제21445호, 2026. 9. 11. 시행 | `sources/kr-pipa-act.txt` |",
  "| EU 규정 | Regulation (EU) 2016/679 (GDPR) | 2016. 4. 27. 채택, 2018. 5. 25. 적용 | `sources/eu-gdpr.txt` |",
].join("\n");

describe("a RecordValue text marked as a Markdown block", () => {
  it("levels the document's headings below the record's level-4 title, sized by their source depth", () => {
    const block = markdown(STANDARD);
    expect(block.querySelectorAll("h1, h2, h3, h4")).toHaveLength(0);
    const title = block.querySelector("h5");
    expect(title?.textContent).toBe("개인정보 관리 기준");
    expect(title?.getAttribute("data-slot")).toBe("console-record-markdown-heading");
    expect(title?.getAttribute("data-level")).toBe("1");
    const section = block.querySelector("h6");
    expect(section?.textContent).toBe("1. 근거 법령");
    expect(section?.getAttribute("data-level")).toBe("2");
  });

  it("draws headings of depth 3 to 6 at level 6, sized 3, 4, 4, 4", () => {
    const block = markdown(["### 셋", "#### 넷", "##### 다섯", "###### 여섯"].join("\n\n"));
    const headings = [...block.querySelectorAll("[data-slot='console-record-markdown-heading']")];
    expect(headings.map((h) => [h.tagName, h.getAttribute("data-level"), h.textContent])).toEqual([
      ["H6", "3", "셋"],
      ["H6", "4", "넷"],
      ["H6", "4", "다섯"],
      ["H6", "4", "여섯"],
    ]);
  });

  it("draws a nested list as a list inside a list item", () => {
    const block = markdown(STANDARD);
    const nested = block.querySelector("ul > li > ul");
    expect(nested).not.toBeNull();
    expect([...(nested as HTMLElement).querySelectorAll("li")].map((li) => li.textContent)).toEqual(["개인정보 보호법", "민법 제766조"]);
    expect(nested?.querySelector("em")?.textContent).toBe("제766조");
  });

  it("draws bold text as strong and inline code in the kit's inline code slot", () => {
    const block = markdown(STANDARD);
    expect(block.querySelector("p strong")?.textContent).toBe("수집, 저장, 표시, 보존, 파기");
    const code = block.querySelector("p code");
    expect(code?.textContent).toBe("sources/");
    expect(code?.getAttribute("data-slot")).toBe("console-record-markdown-code");
  });

  it("makes a link of an http, https or mailto address only, opening outside, and keeps any other as text", () => {
    const block = markdown(
      [
        "[법령정보](https://www.law.go.kr) [문의](mailto:privacy@example.com) [평문](http://example.com)",
        "",
        "[스크립트](javascript:alert(1)) [데이터](data:text/html,<b>x</b>) [상대](/admin/users) [섞인 대소문자](JavaScript:alert(1))",
      ].join("\n"),
    );
    const links = [...block.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://www.law.go.kr/", "mailto:privacy@example.com", "http://example.com/"]);
    for (const a of links) {
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    }
    for (const text of ["스크립트", "데이터", "상대", "섞인 대소문자"]) expect(block.textContent).toContain(text);
    expect(block.innerHTML).not.toContain("javascript:");
    expect(block.innerHTML.toLowerCase()).not.toContain("javascript:");
  });

  it("draws a GFM table with header cells as th and body cells as td, in a container that scrolls sideways", () => {
    const block = markdown(STANDARD);
    const table = block.querySelector("table") as HTMLTableElement;
    expect(table).not.toBeNull();
    expect([...table.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["구분", "법령", "버전", "원문 파일"]);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(table.querySelectorAll("tbody td")).toHaveLength(8);
    expect(table.querySelector("tbody th")).toBeNull();
    const scroller = table.parentElement as HTMLElement;
    expect(scroller.getAttribute("data-slot")).toBe("table-container");
    expect(scroller.className).toContain("overflow-x-auto");
    expect(table.querySelector("td code")?.textContent).toBe("sources/kr-pipa-act.txt");
  });

  it("takes no style, alignment or attribute from the source onto a table cell", () => {
    const block = markdown(["| 왼쪽 | 가운데 |", "| :--- | :---: |", "| a | b |"].join("\n"));
    for (const cell of block.querySelectorAll("th, td")) expect(cell.hasAttribute("style")).toBe(false);
  });

  it("shows raw HTML in the source as text and never as elements, and an image as its alt text", () => {
    const source = [
      '<script>window.__markdownRan = true</script>',
      "",
      '문단 안의 <b onclick="x()">굵게</b> 와 <span style="color:red">빨강</span>',
      "",
      '<img src="https://example.com/a.png" onerror="x()">',
      "",
      "![조직도 그림](https://example.com/chart.png)",
    ].join("\n");
    const block = markdown(source);
    for (const tag of ["script", "b", "span", "img"]) expect(block.querySelector(tag)).toBeNull();
    expect(block.querySelector("[style]")).toBeNull();
    expect(block.querySelector("[onclick], [onerror]")).toBeNull();
    expect(block.textContent).toContain("<script>window.__markdownRan = true</script>");
    expect(block.textContent).toContain('<b onclick="x()">');
    expect(block.textContent).toContain("굵게");
    expect(block.textContent).toContain("조직도 그림");
    expect((window as unknown as { __markdownRan?: boolean }).__markdownRan).toBeUndefined();
  });

  it("opens the parsed address, so an address the browser would resolve against the page opens as checked", () => {
    const block = markdown("[a](http:evil.example/x) [b](HTTPS://Example.com/Path)");
    expect([...block.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["http://evil.example/x", "https://example.com/Path"]);
  });

  it("refuses a scheme hidden behind a tab, an entity, mixed case or a leading space, and a protocol-relative address", () => {
    const block = markdown("[탭](<java\tscript:alert(1)>) [개체](java&#9;script:alert(1)) [대소문자](jAvAsCrIpT:alert(1)) [공백](< javascript:alert(1)>) [상대](//evil.example/x)");
    expect(block.querySelector("a")).toBeNull();
    for (const text of ["탭", "개체", "대소문자", "공백", "상대"]) expect(block.textContent).toContain(text);
  });

  it("resolves a reference link through its definition with the same check", () => {
    const block = markdown(["[법령][law] [스크립트][bad] [짧은]", "", "[law]: https://www.law.go.kr", "[bad]: javascript:alert(1)", "[짧은]: JAVASCRIPT:x"].join("\n"));
    const links = [...block.querySelectorAll("a")];
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([["법령", "https://www.law.go.kr/"]]);
    expect(block.textContent).toContain("스크립트");
    expect(block.textContent).toContain("짧은");
    expect(block.textContent).not.toContain("javascript");
  });

  it("makes a link of a safe autolink and keeps an unsafe one as text", () => {
    const block = markdown("<https://ok.example/x> <privacy@example.com> <javascript:alert(1)>");
    expect([...block.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["https://ok.example/x", "mailto:privacy@example.com"]);
    expect(block.textContent).toContain("javascript:alert(1)");
  });

  it("draws a reference image as its alternative text, loading nothing", () => {
    const block = markdown(["![조직도][chart]", "", "[chart]: https://example.com/chart.png"].join("\n"));
    expect(block.querySelector("img")).toBeNull();
    expect(block.textContent).toBe("조직도");
  });

  it("draws a numbered list with its start, a code block, a block quote, a rule and a hard break", () => {
    const block = markdown(["3. 셋째", "4. 넷째", "", "```", "line <b>1</b>", "  line 2", "```", "", "> 인용 **조문**", "", "---", "", "첫 줄  ", "둘째 줄"].join("\n"));
    const ordered = block.querySelector("ol");
    expect(ordered?.getAttribute("start")).toBe("3");
    expect(ordered?.getAttribute("data-slot")).toBe("console-record-markdown-list");
    expect([...(ordered as HTMLElement).querySelectorAll("li")].map((li) => li.textContent)).toEqual(["셋째", "넷째"]);
    const code = block.querySelector("pre");
    expect(code?.getAttribute("data-slot")).toBe("console-record-markdown-code-block");
    expect(code?.textContent).toBe("line <b>1</b>\n  line 2");
    expect(code?.querySelector("b")).toBeNull();
    const quote = block.querySelector("blockquote");
    expect(quote?.getAttribute("data-slot")).toBe("console-record-markdown-quote");
    expect(quote?.querySelector("strong")?.textContent).toBe("조문");
    expect(block.querySelector("hr")?.getAttribute("data-slot")).toBe("console-record-markdown-rule");
    const broken = block.querySelector("p br");
    expect(broken).not.toBeNull();
    expect(broken?.parentElement?.textContent).toBe("첫 줄둘째 줄");
  });

  it("draws a list with one loose item loose throughout", () => {
    const block = markdown(["- a", "- b", "", "  c", "- d"].join("\n"));
    expect([...block.querySelectorAll("ul > li")].map((li) => li.firstElementChild?.tagName)).toEqual(["P", "P", "P"]);
  });

  it("keeps an escaped pipe inside its cell", () => {
    const block = markdown(["| 항목 | 값 |", "| --- | --- |", "| a \\| b | `x\\|y` |"].join("\n"));
    const cells = [...block.querySelectorAll("tbody td")].map((td) => td.textContent);
    expect(cells).toEqual(["a | b", "x|y"]);
  });

  it("draws a table without a card of its own, its scroll container a focusable region named by the heading before it", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(1200);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
    const twoTables = ["| a | b |", "| --- | --- |", "| 1 | 2 |"].join("\n");
    const block = markdown(["## 1. 근거 법령", "", twoTables, "", twoTables, "", "## 2. 보존 기간", "", twoTables].join("\n"), "Standard");
    expect(block.querySelector('[data-slot="table-card-frame"]')).toBeNull();
    const regions = [...block.querySelectorAll<HTMLElement>('[data-slot="table-container"]')];
    expect(regions).toHaveLength(3);
    for (const region of regions) {
      expect(region.getAttribute("role")).toBe("region");
      expect(region.getAttribute("tabindex")).toBe("0");
    }
    expect(regions.map((region) => region.getAttribute("aria-label"))).toEqual(["1. 근거 법령", "1. 근거 법령 (2)", "2. 보존 기간"]);
  });

  it("names a table before any heading after the block's label", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(1200);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
    const block = markdown(["| a | b |", "| --- | --- |", "| 1 | 2 |"].join("\n"), "Privacy standard");
    expect(block.querySelector('[data-slot="table-container"]')?.getAttribute("aria-label")).toBe("Privacy standard");
  });

  it("is drawn in the prose block's frame: its surface, its bounded height, its word breaking", () => {
    const base = recordMarkdownBlockStyle.base;
    for (const shared of ["max-h-[max(60vh,var(--spacing)*60)]", "overflow-auto", "overscroll-contain", "break-keep", "[overflow-wrap:anywhere]", "font-sans", "text-(length:--fs-body)", "focus-visible:shadow-[var(--focus-halo)]"]) {
      expect(base).toContain(shared);
      expect(recordProseBlockStyle.base).toContain(shared);
    }
    expect(base).not.toContain("whitespace-pre-wrap");
    const block = markdown(STANDARD);
    expect(block.getAttribute("data-part")).toBe("console-notice-box-card");
    expect(block.getAttribute("data-part-tone")).toBe("quiet");
  });

  it("names its region after the value's label, and takes the keyboard only while the document overflows", () => {
    const short = markdown("짧은 문서", "Standard");
    expect(short.getAttribute("role")).toBe("region");
    expect(short.getAttribute("aria-label")).toBe("Standard");
    expect(short.hasAttribute("tabindex")).toBe(false);
    act(() => root?.unmount());
    host?.remove();

    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(2400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const long = markdown(STANDARD, "Standard");
    expect(long.getAttribute("tabindex")).toBe("0");
  });

  it("takes the label of the detail field it stands in", () => {
    const drawn = draw(createElement(RecordDetail, { title: "Standard", sections: [{ key: "body", title: "Body", fields: [{ label: "Privacy standard", value: { text: STANDARD, block: "markdown" }, wide: true }] }] }));
    expect(drawn.querySelector('[data-slot="console-record-markdown-block"]')?.getAttribute("aria-label")).toBe("Privacy standard");
  });

  it("leaves the verbatim and the prose block reading the same source as text", () => {
    for (const block of [true, "prose"] as const) {
      const drawn = draw(createElement(RecordValueView, { value: { text: STANDARD, block } }));
      expect(drawn.querySelector("h1, table, strong")).toBeNull();
      expect(drawn.textContent).toBe(STANDARD);
      act(() => root?.unmount());
      host?.remove();
    }
  });
});
