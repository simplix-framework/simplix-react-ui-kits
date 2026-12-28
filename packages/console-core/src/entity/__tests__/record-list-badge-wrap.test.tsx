import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { cellIn, type RecordColumn } from "../record-list";

type Row = { readonly name: string };
const row: Row = { name: "Yuki Sato" };
const value = (one: Row) => ({ text: one.name, badge: { label: "Correction requested" } });
const html = (column: RecordColumn<Row>) => renderToStaticMarkup(<>{cellIn(column, row)}</>);

/** A badge keeps its words on one line, so beside a long name in a narrow list it was cut at the edge of the column. */
it("lets a badge go under its text in a column that wraps, and in no other", () => {
  const wrapping = html({ key: "name", header: "Name", wrap: true, value });
  expect(wrapping).toMatch(/^<div data-record-cell="wrap"/);
  expect(wrapping).toMatch(/in-data-\[record-cell=wrap\]:flex-wrap[^>]*><span[^>]*>Yuki Sato<\/span>/);
  expect(html({ key: "name", header: "Name", value })).not.toContain("data-record-cell");
});
