import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Dialog, DialogContent, DialogTitle, Popover, PopoverContent, PopoverTrigger, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../../entity/record-detail";
import { PeekHost, usePeekHost } from "../../peek";
import { DayLanes, StageBoard } from "../../screen";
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

/** What a page draws that is no list: its rows are named by something else than the record they open. */
interface Visitor {
  readonly key: string;
  readonly visit: string;
  readonly name: string;
  readonly state: string;
}
const VISITORS: readonly Visitor[] = [
  { key: "p1", visit: "v1", name: "Hong", state: "Expected" },
  { key: "p2", visit: "v2", name: "Kim", state: "On site" },
  { key: "p3", visit: "v2", name: "Lee", state: "On site" },
];
let visitors: (next: readonly Visitor[]) => void;
function Desk({ shape }: { readonly shape: "lanes" | "board" }) {
  const [search, setSearch] = useState<ConsoleSearch>({});
  const [rows, setRows] = useState(VISITORS);
  const [waiting, setWaiting] = useState(false);
  visitors = setRows;
  return (
    <UIProvider>
      <CrudPage
        spec={{ title: "Desk" }}
        search={search}
        onNavigate={setSearch}
        renderList={(nav) => (
          <>
            <Popover open={waiting} onOpenChange={setWaiting}>
              <PopoverTrigger asChild><button type="button" data-focus-key="task/desk">Waiting</button></PopoverTrigger>
              <PopoverContent>
                <div data-focus-key="task/desk">
                  <button type="button" onClick={() => { setWaiting(false); nav.showDetail("v1"); }}>Hong waits</button>
                </div>
              </PopoverContent>
            </Popover>
            {shape === "lanes" ? (
              <DayLanes
                label="Today"
                scale={12}
                heads={{ name: "Visitor", time: "Plan" }}
                lanes={rows.map(({ key: lane, name, state }) => ({ key: lane, name, bars: [], accessibleName: `${state} ${name}` }))}
                onOpen={(lane) => nav.showDetail(rows.find((one) => one.key === lane)!.visit)}
              />
            ) : (
              <StageBoard label="Visits" columns={["Expected", "On site", "Gone"].map((state) => ({ key: state, label: state, count: null, empty: "None", cards: rows.filter((one) => one.state === state).map(({ visit, name, key: card }) => ({ key: card, title: name, onOpen: () => nav.showDetail(visit) })) }))} />
            )}
          </>
        )}
        renderDetail={(id) => <RecordDetail title={`Visit ${id}`} sections={[]} />}
      />
    </UIProvider>
  );
}
/** The control of a visitor: the first one of a lane, or a card. */
const rowOf = (name: string) => [...document.querySelectorAll<HTMLElement>("[data-focus-key] button")].find((one) => (one.getAttribute("aria-label") ?? one.textContent ?? "").includes(name))!;
const open = async (name: string) => {
  act(() => rowOf(name).focus());
  await key("Enter");
  act(() => rowOf(name).click());
  await later();
};

describe.each(["lanes", "board"] as const)("the keyboard and the record of a page of %s, on a phone", (shape) => {
  beforeEach(() => {
    phone = true;
    act(() => root?.render(createElement(Desk, { shape })));
  });

  it("comes back to the visitor of the visit it was opened from, and not to another one of it", async () => {
    await open("Lee");
    expect(held()).toBe("Visit v2");
    expect(rowOf("Lee")).toBeUndefined();
    await key("Escape");
    expect(document.activeElement).toBe(rowOf("Lee"));
  });

  it("finds the visitor where they stand by then, under another state, and brings them in sight", async () => {
    await open("Hong");
    act(() => visitors([VISITORS[1]!, VISITORS[2]!, { ...VISITORS[0]!, state: "Gone" }]));
    const shown = vi.mocked(Element.prototype.scrollIntoView);
    shown.mockClear();
    await key("Escape");
    expect(document.activeElement).toBe(rowOf("Hong"));
    expect(shown.mock.contexts).toContain(rowOf("Hong"));
  });

  it("goes to the row in their place where they are shown no more", async () => {
    await open("Kim");
    act(() => visitors([VISITORS[0]!, VISITORS[2]!]));
    await key("Escape");
    expect(document.activeElement).toBe(rowOf("Lee"));
  });

  it("goes to the tile whose list closed as the visit was opened from it", async () => {
    await press("Waiting");
    await press("Hong waits");
    expect(held()).toBe("Visit v1");
    await key("Escape");
    expect(held()).toBe("Waiting");
  });
});
