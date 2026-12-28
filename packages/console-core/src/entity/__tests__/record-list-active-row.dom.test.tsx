import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordList, type RecordColumn } from "../record-list";

/** A record opened from a notice or a link marks its row wherever it stands; the reader is brought to it once (F-S-240). */

interface Row {
  readonly id: string;
  readonly name: string;
}

const rows: readonly Row[] = Array.from({ length: 12 }, (_, index) => ({ id: `r${index}`, name: `Row ${index}` }));
const columns: readonly RecordColumn<Row>[] = [{ key: "name", header: "Name", field: "name" }];

let root: Root;
let host: HTMLElement;
const brought = vi.fn();

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  brought.mockClear();
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    brought(this.textContent);
  };
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const adapter = new I18nextAdapter({ defaultLocale: "en", fallbackLocale: "en" });

function draw(drawn: readonly Row[], active: string | null) {
  act(() =>
    root.render(
      <I18nProvider adapter={adapter}>
        <UIProvider>
          <RecordList<Row> rows={drawn} columns={columns} rowId={(row) => row.id} activeRowId={active} pageSize={20} />
        </UIProvider>
      </I18nProvider>,
    ),
  );
}

describe("the row of an open record", () => {
  it("is brought into sight when it is first drawn, and once", () => {
    draw([], "r9");
    expect(brought).not.toHaveBeenCalled();
    draw(rows, "r9");
    expect(brought).toHaveBeenCalledTimes(1);
    expect(brought.mock.calls[0]?.[0]).toContain("Row 9");
    // The list read again under the open record leaves the reader where they scrolled to.
    draw([...rows], "r9");
    expect(brought).toHaveBeenCalledTimes(1);
  });

  it("is brought again for another record, and nothing moves without one", () => {
    draw(rows, null);
    expect(brought).not.toHaveBeenCalled();
    draw(rows, "r3");
    draw(rows, "r11");
    expect(brought.mock.calls.map((call) => String(call[0]))).toEqual([expect.stringContaining("Row 3"), expect.stringContaining("Row 11")]);
    draw(rows, null);
    draw(rows, "r11");
    expect(brought).toHaveBeenCalledTimes(3);
  });
});
