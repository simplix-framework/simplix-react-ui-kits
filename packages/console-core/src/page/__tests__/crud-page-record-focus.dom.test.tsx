import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Dialog, DialogContent, DialogTitle, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../../entity/record-detail";
import { PeekHost, usePeekHost } from "../../peek";
import { ConsoleCommandPalette } from "../../shell/command-palette";
import { CrudPage, type CrudPagePresentation } from "../crud-page";
import type { ConsoleSearch } from "../types";

/** The keyboard goes with the record a reader opens from its list, from the palette or from a peek, and comes back once it is closed. */

let root: Root | undefined;
let host: HTMLElement | undefined;
let phone = false;
beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("CSS", { escape: (text: string) => text });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 767px"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  Element.prototype.scrollIntoView = vi.fn();
});
beforeEach(() => {
  phone = false;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

let palette: (open: boolean) => void;
function Rows({ show }: { readonly show: (id: string) => void }) {
  const { open, close } = usePeekHost();
  const peek = (id: string) =>
    open({
      render: () => (
        <Dialog open onOpenChange={(next) => (next ? undefined : close())}>
          <DialogContent>
            <DialogTitle>{`Peek ${id}`}</DialogTitle>
            <button type="button" onClick={() => peek("2")}>Next</button>
            <button type="button" onClick={() => { close(); show(id); }}>Open the record</button>
          </DialogContent>
        </Dialog>
      ),
    });
  return (
    <>
      {["1", "2"].map((id) => (
        <div key={id} data-testid={`list-row-${id}`}>
          <button type="button" onClick={() => show(id)}>{`View ${id}`}</button>
          <button type="button" onClick={() => peek(id)}>{`Peek at ${id}`}</button>
        </div>
      ))}
    </>
  );
}
function Page({ presentation }: { readonly presentation: CrudPagePresentation }) {
  const [search, setSearch] = useState<ConsoleSearch>({});
  const [searching, setSearching] = useState(false);
  palette = setSearching;
  return (
    <UIProvider>
      <PeekHost>
        <button type="button" onClick={() => setSearching(true)}>Search</button>
        <ConsoleCommandPalette open={searching} onOpenChange={setSearching} commands={[{ key: "one", group: "go", label: "Card 1", run: () => setSearch({ id: "1" }) }]} />
        <CrudPage
          spec={{ title: "Cards" }}
          search={search}
          onNavigate={setSearch}
          presentation={presentation}
          renderList={(nav) => <Rows show={nav.showDetail} />}
          renderDetail={(id) => <RecordDetail title={`Card ${id}`} sections={[]} />}
        />
      </PeekHost>
    </UIProvider>
  );
}
const draw = (presentation: CrudPagePresentation) => act(() => root?.render(createElement(Page, { presentation })));

const later = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 20))));
const button = (name: string) => [...document.querySelectorAll("button")].find((one) => one.textContent === name) as HTMLButtonElement;
const held = () => document.activeElement?.textContent;
const key = async (name: string) => {
  act(() => void document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })));
  await later();
};
async function press(name: string): Promise<void> {
  const control = button(name);
  act(() => control.focus());
  await key("Enter");
  act(() => control.click());
  await later();
}

describe("the keyboard and the record of a list page", () => {
  it.each([
    ["beside the list", "panel", false],
    ["in the list's place", "page", false],
    ["on a phone", "panel", true],
  ] as const)("goes to the heading of the record that opens %s, and back to its row", async (_, presentation, narrow) => {
    phone = narrow;
    draw(presentation);
    await press("View 2");
    expect(held()).toBe("Card 2");
    await key("Escape");
    expect(document.querySelector("h2")).toBeNull();
    expect(held()).toBe("View 2");
  });

  it("stays on the record the palette opened", async () => {
    draw("panel");
    await press("Search");
    expect(document.activeElement?.tagName).toBe("INPUT");
    await key("Enter");
    expect(held()).toBe("Card 1");
    act(() => palette(true));
    await later();
    await key("Escape");
    expect(held()).toBe("Card 1");
  });

  it("comes back from a peek, from two that were stacked too, and stays on the record a peek opened", async () => {
    draw("panel");
    await press("Peek at 1");
    expect(document.querySelector('[role="dialog"]')?.contains(document.activeElement)).toBe(true);
    await key("Escape");
    expect(held()).toBe("Peek at 1");
    await press("Peek at 1");
    await press("Next");
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe("Peek 2");
    await key("Escape");
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe("Peek 1");
    await key("Escape");
    expect(held()).toBe("Peek at 1");
    await press("Peek at 2");
    await press("Open the record");
    expect(held()).toBe("Card 2");
  });
});
