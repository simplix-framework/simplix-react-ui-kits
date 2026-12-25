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

/** Draws a form of one field, opens its calendar and returns the button of a day. */
async function openedDay(field: Field, day: string) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Visit", submitLabel: "Save", sections: [{ key: "main", fields: [field] }], onSubmit: () => {} }) }));
    await Promise.resolve();
  });
  await act(async () => {
    host?.querySelector<HTMLButtonElement>(`[data-record-field="${field.key}"] button[data-empty]`)?.click();
    await Promise.resolve();
  });
  return [...document.querySelectorAll('[data-slot="calendar-day"]')].find((button) => button.textContent === day);
}

const dayState = (date: Date) => (date.getDate() === 25 ? { disabled: true, reason: "Christmas Day" } : undefined);

describe("the days a date field of a form closes", () => {
  it.each([
    { key: "day", label: "Day", kind: "date", value: "2024-12-10", dayState },
    { key: "at", label: "At", kind: "datetime", value: "2024-12-10T09:00:00+09:00", zone: "Asia/Seoul", dayState },
    { key: "period", label: "Period", kind: "range", granularity: "date", value: { from: "2024-12-10", to: "2024-12-12" }, dayState },
    { key: "stay", label: "Stay", kind: "range", granularity: "datetime", zone: "Asia/Seoul", value: { from: "2024-12-10T09:00:00+09:00", to: "2024-12-10T18:00:00+09:00" }, dayState },
  ] as Field[])("reach the calendar of a $kind field with their reason ($key)", async (field) => {
    const day = await openedDay(field, "25");
    expect(day?.getAttribute("aria-disabled")).toBe("true");
    expect(day?.getAttribute("title")).toBe("Christmas Day");
    expect(document.querySelector('[data-slot="calendar-legend"]')?.textContent).toBe("25 Christmas Day");
  });
});

describe("the bounds of a date field of a form", () => {
  const bounded = { key: "day", label: "Day", kind: "date", value: "2024-12-10", min: "2024-12-05", max: "2024-12-20" } as Field;
  const closed = async (field: Field, day: string) => ((await openedDay(field, day)) as HTMLButtonElement).disabled;

  it.each([["4", true], ["5", false], ["20", false], ["21", true]] as const)("close the days outside them (%s)", async (day, expected) => {
    expect(await closed(bounded, day)).toBe(expected);
  });

  it("leave every day open where none is given", async () => {
    expect(await closed({ key: "day", label: "Day", kind: "date", value: "2024-12-10" }, "4")).toBe(false);
  });
});
