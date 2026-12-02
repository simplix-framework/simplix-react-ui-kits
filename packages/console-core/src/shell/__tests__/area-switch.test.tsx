import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { ConsoleAreaSwitch, type ConsoleArea } from "../area-switch";

const html = (areas: readonly ConsoleArea[]) =>
  renderToStaticMarkup(
    createElement(UIProvider, {
      children: createElement(ConsoleAreaSwitch, { areas, current: "work", onSelect: () => undefined }),
    }),
  );

describe("ConsoleAreaSwitch", () => {
  it("draws an area's icon before its label, hidden from assistive technology", () => {
    const out = html([{ key: "work", label: "Work", icon: createElement("svg", { "data-testid": "mark" }) }]);
    const tab = /<button[^>]*role="tab"[^>]*>(.*?)<\/button>/.exec(out)?.[1] ?? "";
    expect(tab).toMatch(/^<span[^>]*aria-hidden="true"[^>]*data-slot="console-area-tab-icon"[^>]*><svg data-testid="mark"><\/svg><\/span>Work$/);
  });

  it("draws no icon slot for an area that passes none", () => {
    const out = html([{ key: "work", label: "Work" }]);
    expect(out).not.toContain("console-area-tab-icon");
    expect(/<button[^>]*role="tab"[^>]*>(.*?)<\/button>/.exec(out)?.[1]).toBe("Work");
  });
});
