import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { cellIn, cellOf, type RecordColumn } from "../record-list";

type Row = { readonly label: string };
const row: Row = { label: "A-017" };
const html = (node: ReturnType<typeof cellIn>) => renderToStaticMarkup(<>{node}</>);

/** A column marked `emphasis` draws its text emphasised (a card's label read as the row's name). */
describe("an emphasised column", () => {
  const emphasised: RecordColumn<Row> = { key: "label", header: "Label", field: "label", emphasis: true };
  const plain: RecordColumn<Row> = { key: "label", header: "Label", field: "label" };

  it("draws its cell inside the emphasis slot", () => {
    expect(html(cellIn(emphasised, row))).toMatch(/^<span[^>]*data-slot="console-record-cell-emphasis"[^>]*>A-017<\/span>$/);
  });

  it("keeps the emphasis inside a fluid column's fill", () => {
    const out = html(cellIn({ ...emphasised, minWidth: 140 }, row));
    expect(out).toMatch(/^<div class="block truncate-halo"><span[^>]*data-slot="console-record-cell-emphasis"[^>]*>A-017<\/span><\/div>$/);
  });

  it("emphasises the value a column builds as well, and the card title drawn through cellOf", () => {
    expect(html(cellOf({ ...emphasised, value: (one: Row) => one.label }, row))).toMatch(/data-slot="console-record-cell-emphasis"[^>]*>A-017</);
  });

  it("leaves a column without the option as it was", () => {
    expect(html(cellIn(plain, row))).toBe("A-017");
  });
});
