import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { CopyableDetailField, type CopyableDetailFieldProps } from "../copyable-detail-field";

const URL = "http://localhost/portal/invite#eyJhbGciOiJIUzI1NiJ9abcdefghijklmnopqrstuvwxyz";

const html = (props: Partial<CopyableDetailFieldProps> = {}) =>
  renderToStaticMarkup(createElement(UIProvider, { children: createElement(CopyableDetailField, { label: "Link", layout: "inline", value: URL, ...props }) }));

describe("a copyable row beside a long address", () => {
  it("breaks the address anywhere, so the copy control stays inside the row", () => {
    const out = html();
    const text = out.slice(0, out.indexOf(URL));
    expect(text.slice(text.lastIndexOf("<span"))).toContain("wrap-anywhere");
    expect(out.indexOf("<button")).toBeGreaterThan(out.indexOf(URL));
  });

  it("draws the control on hover, and at once where the row is there to be copied from", () => {
    expect(html()).toContain('data-control="quiet"');
    expect(html({ copyShown: true })).toContain('data-control="shown"');
  });
});
