import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createScrollPlaces } from "../scroll-places";

/** A history that counts its entries and names its moves as TanStack Router's does. */
function memoryHistory(first: string) {
  const entries = [first];
  let index = 0;
  const listeners = new Set<(change: { action: { type: string } }) => void>();
  const say = (type: string) => listeners.forEach((listener) => listener({ action: { type } }));
  return {
    get location() {
      return { pathname: entries[index]!.split("?")[0]!, state: { __TSR_index: index } };
    },
    subscribe: (listener: (change: { action: { type: string } }) => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    push(path: string) {
      entries.splice(++index, Infinity, path);
      say("PUSH");
    },
    replace(path: string) {
      entries[index] = path;
      say("REPLACE");
    },
    go(by: number) {
      index += by;
      say(by < 0 ? "BACK" : "FORWARD");
    },
  };
}

let region: HTMLElement;
/** How far the region can be scrolled now, which a browser holds `scrollTop` to. */
let room: number;
let stop: () => void;

beforeEach(() => {
  region = document.createElement("main");
  document.body.append(region);
  room = 2000;
  let top = 0;
  Object.defineProperty(region, "scrollTop", {
    get: () => Math.min(top, room),
    set: (value: number) => {
      top = Math.min(value, room);
    },
  });
});
afterEach(() => {
  stop();
  region.remove();
});

/** The region with its first screen drawn. `push`, `replace` and `go` draw the screen they lead to. */
function open(first: string) {
  const history = memoryHistory(first);
  const places = createScrollPlaces(history, () => region);
  stop = places.follow();
  places.drawn();
  const drawing = <Args extends unknown[]>(move: (...args: Args) => void) => (...args: Args) => {
    move(...args);
    places.drawn();
  };
  return { history, push: drawing(history.push), replace: drawing(history.replace), go: drawing(history.go) };
}

/** What the screen draws once its records have come, which gives the region that much room. */
async function grow(to: number) {
  room = to;
  region.append(document.createElement("p"));
  await Promise.resolve();
}

describe("where a screen opens in the region that scrolls", () => {
  it("is its top, however far down the screen before it was read", () => {
    const screens = open("/policy");
    region.scrollTop = 1500;
    screens.push("/dashboard");
    expect(region.scrollTop).toBe(0);
  });

  it("is where it was left, on the way back and on the way forward", () => {
    const screens = open("/policy");
    region.scrollTop = 1500;
    screens.push("/dashboard");
    region.scrollTop = 300;
    screens.go(-1);
    expect(region.scrollTop).toBe(1500);
    screens.go(1);
    expect(region.scrollTop).toBe(300);
  });

  it("does not change with the search of one path, and the way back finds the place of that entry", () => {
    const screens = open("/visits");
    region.scrollTop = 800;
    screens.push("/visits?id=7");
    expect(region.scrollTop).toBe(800);
    screens.replace("/visits?id=7&tab=history");
    expect(region.scrollTop).toBe(800);
    screens.push("/dashboard");
    screens.go(-1);
    expect(region.scrollTop).toBe(800);
  });

  it("waits for a screen that still reads its records, and is the reader's once they move the page", async () => {
    const screens = open("/policy");
    region.scrollTop = 1500;
    screens.push("/dashboard");
    room = 0;
    screens.go(-1);
    expect(region.scrollTop).toBe(0);
    // An address the screen writes as it opens is no other screen, and does not end the wait.
    screens.replace("/policy?tab=visit");
    await grow(600);
    expect(region.scrollTop).toBe(600);
    await grow(2000);
    expect(region.scrollTop).toBe(1500);
    window.dispatchEvent(new Event("wheel"));
    region.scrollTop = 200;
    await grow(2400);
    expect(region.scrollTop).toBe(200);
  });

  it("leaves the row in sight that took the focus back, where it stands elsewhere by then", async () => {
    const screens = open("/desk");
    region.scrollTop = 800;
    screens.push("/dashboard");
    screens.go(-1);
    const row = region.appendChild(Object.assign(document.createElement("div"), { innerHTML: '<button type="button">Hong</button>' }));
    row.scrollIntoView = vi.fn();
    row.querySelector("button")!.focus();
    // Any other control stays where it is: the place the screen was left at is the reader's.
    await grow(2000);
    expect(row.scrollIntoView).not.toHaveBeenCalled();
    row.dataset.focusKey = "day-lanes/p1";
    await grow(2000);
    expect(region.scrollTop).toBe(800);
    expect(row.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("is held a moment longer, over what the page draws above the screen and the browser makes up for, and no more after it", async () => {
    vi.useFakeTimers();
    const screens = open("/policy");
    region.scrollTop = 1500;
    screens.push("/dashboard");
    screens.go(-1);
    expect(region.style.overflowAnchor).toBe("none");
    region.scrollTop = 1580;
    await grow(2400);
    expect(region.scrollTop).toBe(1500);
    vi.advanceTimersByTime(1000);
    expect(region.style.overflowAnchor).toBe("");
    region.scrollTop = 1580;
    await grow(2500);
    expect(region.scrollTop).toBe(1580);
    vi.useRealTimers();
  });

  it("is that of the box around the region while a stylesheet leaves the scrolling to it", () => {
    const shell = document.createElement("div");
    shell.style.overflowY = "auto";
    document.body.append(shell);
    shell.append(region);
    const screens = open("/visits");
    region.style.overflowY = "visible";
    shell.scrollTop = 400;
    screens.push("/dashboard");
    expect(shell.scrollTop).toBe(0);
    screens.go(-1);
    expect(shell.scrollTop).toBe(400);
    shell.remove();
  });

  it("is let go of once the reader moves the page before it is reached", async () => {
    const screens = open("/policy");
    region.scrollTop = 1500;
    screens.push("/dashboard");
    room = 100;
    screens.go(-1);
    window.dispatchEvent(new Event("wheel"));
    await grow(2000);
    expect(region.scrollTop).toBe(100);
  });

  it("is kept for a reader who left before it was reached", () => {
    const screens = open("/policy");
    region.scrollTop = 1500;
    screens.push("/dashboard");
    room = 0;
    screens.go(-1);
    room = 2000;
    screens.go(1);
    expect(region.scrollTop).toBe(0);
    screens.go(-1);
    expect(region.scrollTop).toBe(1500);
  });

  it("is its top again once the reader had gone back and opens it anew", () => {
    const screens = open("/a");
    screens.push("/b");
    region.scrollTop = 900;
    screens.go(-1);
    screens.push("/b");
    expect(region.scrollTop).toBe(0);
  });

  it("is kept for the hundred entries around the present one", () => {
    const screens = open("/a");
    region.scrollTop = 700;
    screens.push("/b");
    region.scrollTop = 300;
    for (let at = 0; at < 101; at++) screens.push(`/c${at}`);
    screens.go(-102);
    expect(region.scrollTop).toBe(0);
    screens.go(1);
    expect(region.scrollTop).toBe(0);
    screens.go(1);
    region.scrollTop = 500;
    screens.go(1);
    screens.go(-1);
    expect(region.scrollTop).toBe(500);
  });

  it("is not that of an address that led on before its screen was drawn", () => {
    const screens = open("/a");
    region.scrollTop = 700;
    screens.history.push("/old-address");
    screens.replace("/b");
    expect(region.scrollTop).toBe(0);
    screens.go(-1);
    expect(region.scrollTop).toBe(700);
  });

  it("is left to the first screen, which may have opened at a field of its own", () => {
    const history = memoryHistory("/policy");
    const places = createScrollPlaces(history, () => region);
    stop = places.follow();
    region.scrollTop = 400;
    places.drawn();
    expect(region.scrollTop).toBe(400);
  });
});
