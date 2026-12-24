import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConsoleContentColumn } from "../content-column";

/**
 * The room under the last card settles, whatever the content does with it. The layout is a model:
 * jsdom draws nothing, so the region answers the height its content, the room and an entrance that
 * draws the content low would give it.
 */

vi.mock("../page-header", () => ({ ConsolePageHeader: () => null }));
vi.mock("../self-access-notice", () => ({ SelfAccessNotice: () => null }));

const WINDOW = 747;
const GAP = 20;

/** What the screen holds: the height it needs, and how far an entrance draws it below its place. */
const screen = { needs: 300, lift: 0 };
let measured = 0;
let phone = false;
let frames: FrameRequestCallback[] = [];
let resized: (() => void)[] = [];

let root: Root | undefined;
let host: HTMLElement | undefined;

const region = () => host?.querySelector("main") as HTMLElement;
const spacer = () => region().querySelector<HTMLElement>("[aria-hidden]") as HTMLElement;
const roomOf = (el: HTMLElement) => (el.hidden ? 0 : el.classList.contains("h-10") ? 40 : 8);
const takenByRoom = () => (spacer().hidden ? 0 : roomOf(spacer()) + GAP);

beforeEach(() => {
  Object.assign(screen, { needs: 300, lift: 0 });
  measured = 0;
  phone = false;
  frames = [];
  resized = [];
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resized.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const real = window.getComputedStyle.bind(window);
  vi.stubGlobal("getComputedStyle", (el: Element) => (el === spacer().parentElement ? { rowGap: `${GAP}px` } : real(el)));
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.tagName === "MAIN" ? WINDOW : 0;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this === spacer() ? roomOf(this) : 0;
  });
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
    return (this.hidden ? [] : [{}]) as unknown as DOMRectList;
  });
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
    if (this.tagName !== "MAIN") return 0;
    measured += 1;
    // The content takes what the room leaves of the window, and no less than it needs.
    const content = Math.max(screen.needs, WINDOW - takenByRoom());
    return Math.max(WINDOW, content + takenByRoom(), content + screen.lift);
  });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function draw(child: string) {
  act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleContentColumn, { children: createElement("section", { key: child }, child) }) })));
}

async function open(child = "list") {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  draw(child);
  await run(5);
}

/** Lets a number of frames pass: the observers report, and every callback asked for runs once. */
async function run(count: number) {
  for (let i = 0; i < count; i++) {
    await act(async () => {
      await Promise.resolve();
      const due = frames;
      frames = [];
      for (const callback of due) callback(0);
    });
  }
}

/** The room drawn once nothing changes any more, and how many times it was measured on the way. */
async function settled() {
  measured = 0;
  await run(60);
  const times = measured;
  const room = roomOf(spacer());
  await run(10);
  expect(roomOf(spacer())).toBe(room);
  expect(measured).toBe(times);
  return { room, times };
}

describe("the room under the last card", () => {
  it("settles on a phone where the content gives way to it and an entrance draws the content 4px low", async () => {
    phone = true;
    await open("the record at 800px");
    expect(roomOf(spacer())).toBe(0);
    // Under 768px the panel mounts again and rises into its place.
    screen.lift = 4;
    draw("the record at 760px");
    const { room, times } = await settled();
    expect(room).toBe(0);
    expect(times).toBeLessThanOrEqual(2);
  });

  it("stays in the tree while its height changes, so no observer reports it", async () => {
    phone = true;
    await open();
    const was = spacer();
    screen.needs = 1500;
    draw("a long list");
    await run(5);
    expect(roomOf(spacer())).toBe(40);
    screen.needs = 300;
    draw("a short list");
    await run(5);
    expect(roomOf(spacer())).toBe(0);
    expect(spacer()).toBe(was);
  });

  it("does not take an overflow of a few px that appears and goes for scrolling", async () => {
    await open();
    for (const lift of [4, 0, 4]) {
      screen.lift = lift + (lift > 0 ? 8 + GAP : 0);
      draw(`lift ${lift} ${Math.random()}`);
      expect(await settled()).toEqual({ room: 8, times: 1 });
    }
  });

  it("judges again what an animation drew further out, once the animation ends", async () => {
    phone = true;
    await open();
    screen.lift = 60;
    draw("a sheet on its way in");
    const { times } = await settled();
    expect(times).toBeLessThanOrEqual(2);
    screen.lift = 0;
    region().querySelector("section")?.dispatchEvent(new Event("animationend", { bubbles: true }));
    expect((await settled()).room).toBe(0);
  });

  it("gives a list that grows past the window its room, and takes it back when the list is short again", async () => {
    await open();
    expect(roomOf(spacer())).toBe(8);
    screen.needs = WINDOW + 200;
    draw("two pages of rows");
    expect(await settled()).toEqual({ room: 40, times: 1 });
    // A screen that is taller than the window by less than the room is still one that scrolls.
    screen.needs = WINDOW + 12;
    draw("a page of rows");
    expect(await settled()).toEqual({ room: 40, times: 1 });
    screen.needs = WINDOW - 30;
    draw("a screen that fits, and would not with the room");
    expect(await settled()).toEqual({ room: 8, times: 1 });
  });

  it("is measured once in a frame, however much a route change replaced", async () => {
    await open();
    measured = 0;
    for (const route of ["visits", "cards", "grants"]) draw(route);
    for (const report of resized) report();
    await run(1);
    expect(measured).toBe(1);
  });
});
