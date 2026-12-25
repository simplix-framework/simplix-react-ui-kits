import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

type Field = NonNullable<RecordFormProps["sections"][number]["fields"]>[number];

/** Draws a form of one field, opens its calendar and says which days of the month can be pressed. */
async function openDays(field: Field): Promise<readonly string[]> {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Stay", submitLabel: "Save", sections: [{ key: "main", fields: [field] }], onSubmit: () => {} }) }));
    await Promise.resolve();
  });
  await act(async () => {
    host?.querySelector<HTMLButtonElement>(`[data-record-field="${field.key}"] button[data-empty]`)?.click();
    await Promise.resolve();
  });
  return [...document.querySelectorAll<HTMLButtonElement>('[data-slot="calendar-day"]')].filter((day) => !day.disabled && day.getAttribute("aria-disabled") !== "true").map((day) => day.textContent ?? "");
}

const stay = { key: "end", label: "End", kind: "datetime", value: "2024-12-25T10:00:00Z", zone: "Asia/Seoul" } as const;

describe("the range of a datetime field", () => {
  it("leaves the days between its two instants to press, read on the clock of the field's zone", async () => {
    // 19:00 on the 25th to 23:59 on the 26th in Seoul, which is still the 26th in UTC as well as 14:59 of it.
    expect(await openDays({ ...stay, min: "2024-12-25T10:00:00Z", max: "2024-12-26T14:59:00Z" })).toEqual(["25", "26"]);
  });

  it("counts a day by the zone and not by the reader's own clock", async () => {
    // 00:30 on the 26th in Seoul is the 25th in UTC.
    expect(await openDays({ ...stay, value: "2024-12-25T16:00:00Z", min: "2024-12-25T15:30:00Z", max: "2024-12-26T14:59:00Z" })).toEqual(["26"]);
  });

  it("closes no day without one", async () => {
    expect((await openDays(stay)).length).toBeGreaterThanOrEqual(31);
  });
});
