import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { RecordList, type RecordColumn, type RecordListProps } from "../record-list";

// A page's hint names the fields the search looks in. It no longer says that the box searches, so the
// box draws the magnifier and takes the room the longer words need.

interface Row {
  readonly id: string;
  readonly name: string;
}

const columns: readonly RecordColumn<Row>[] = [{ key: "name", header: "Name", field: "name", minWidth: 160 }];
const MAGNIFIER = 'data-slot="console-quick-search-icon"';

const draw = (extra: Partial<RecordListProps<Row>> = {}): string =>
  renderToStaticMarkup(createElement(UIProvider, { children: createElement(RecordList<Row>, { rows: [{ id: "1", name: "Kim" }], columns, rowId: (row) => row.id, ...extra }) }));

describe("the search box of a RecordList", () => {
  it("draws the magnifier beside a page's hint and is wider for it", () => {
    const out = draw({ searchPlaceholder: "Name, company, email, phone" });
    expect(out).toContain('placeholder="Name, company, email, phone"');
    expect(out).toContain(MAGNIFIER);
    expect(out).toContain("w-72");
  });

  it("keeps the framework's words and its own width without a hint", () => {
    const out = draw();
    expect(out).not.toContain(MAGNIFIER);
    expect(out).toContain("w-60");
  });

  it("leaves the magnifier to the framework where the box answers a key", () => {
    expect(draw({ searchPlaceholder: "Name", keyboard: true })).not.toContain(MAGNIFIER);
  });
});
