import { createElement } from "react";
import { UIProvider } from "@simplix-react/ui";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RecordComparison, type RecordComparisonProps } from "../record-comparison";

const COMPARED: RecordComparisonProps = {
  label: "The two profiles",
  columns: [
    { key: "stays", title: "Stays", badge: { label: "Primary" } },
    { key: "goes", title: "Is absorbed" },
  ],
  rows: [
    { label: "Name", values: ["Nina Berg", "Nina Berg"] },
    { label: "Email", values: ["nina@example.com", undefined] },
  ],
};

const html = renderToStaticMarkup(createElement(UIProvider, { children: createElement(RecordComparison, COMPARED) }));
const text = (markup: string) => markup.replace(/<[^>]+>/g, "");
const cells = (row: string) => [...row.matchAll(/<(td|th)[^>]*role="(\w+)"[^>]*>(.*?)<\/\1>/gs)].map((cell) => [cell[2], text(cell[3] ?? "")]);
const rows = [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((row) => cells(row[1] ?? ""));

describe("RecordComparison", () => {
  it("reads as a table whose cells belong to a record and to a value, whatever the box draws it as", () => {
    expect(html).toContain('role="table" aria-label="The two profiles"');
    expect(rows[0]).toEqual([["cell", ""], ["columnheader", "StaysPrimary"], ["columnheader", "Is absorbed"]]);
    expect(rows[1]).toEqual([["rowheader", "Name"], ["cell", "Nina Berg"], ["cell", "Nina Berg"]]);
  });

  it("draws the kit's own mark where a record has no value, and never an empty cell", () => {
    expect(rows[2]?.slice(0, 2)).toEqual([["rowheader", "Email"], ["cell", "nina@example.com"]]);
    expect(rows[2]?.[2]?.[1]).not.toBe("");
  });
});
