import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

const drawn = (section: Partial<RecordFormProps["sections"][number]>) =>
  renderToStaticMarkup(createElement(UIProvider, { children: createElement(RecordForm, { title: "Block an address", submitLabel: "Save", sections: [{ key: "main", fields: [{ key: "reason", kind: "text", label: "Reason", value: "" }], ...section }] }) }));

describe("what a section of a form is for", () => {
  it("stands under the title of a section that does not fold", () => {
    const out = drawn({ title: "Places", description: "Where the visitor may go." });
    expect(out.split("Where the visitor may go.")).toHaveLength(2);
    expect(out.indexOf("Places")).toBeLessThan(out.indexOf("Where the visitor may go."));
    expect(out.indexOf("Where the visitor may go.")).toBeLessThan(out.indexOf("Reason"));
  });

  it("opens the fields of a section that has no title", () => {
    const out = drawn({ description: "Every screen is closed to the address.", columns: 2 });
    expect(out.split("Every screen is closed to the address.")).toHaveLength(2);
    expect(out).toContain('data-slot="console-form-section-description"');
    expect(out.indexOf("Every screen is closed to the address.")).toBeLessThan(out.indexOf("Reason"));
  });

  it("is drawn once in a section that folds", () => {
    expect(drawn({ title: "Mail", description: "Who the mail is from.", foldable: true }).split("Who the mail is from.")).toHaveLength(2);
  });
});
