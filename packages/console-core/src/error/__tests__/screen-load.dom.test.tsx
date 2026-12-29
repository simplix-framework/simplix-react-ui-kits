import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useUnsavedInput } from "../../entity/unsaved-input";
import { holdFailedScreenLoads, ScreenLoadErrorPage, type ScreenLoadErrorPageProps } from "../screen-load";

vi.mock("@tanstack/react-router", async (original) => ({ ...(await original<Record<string, unknown>>()), Link: ({ children }: { children: unknown }) => createElement("a", { href: "/" }, children as never) }));

const reload = vi.fn();
const answers = vi.fn<() => Promise<{ ok: boolean }>>();
let online = true;
let root: Root | undefined;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", answers);
  vi.stubGlobal("location", { href: "https://console.example/my-downloads", reload });
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  online = true;
  sessionStorage.clear();
  reload.mockClear();
  answers.mockReset().mockResolvedValue({ ok: true });
  host = document.createElement("div");
  document.body.append(host);
});

afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const open = (props: ScreenLoadErrorPageProps = {}, beside?: () => null) =>
  act(async () => {
    root = createRoot(host);
    root.render(createElement("div", null, beside ? createElement(beside) : null, createElement(ScreenLoadErrorPage, props)));
  });
const title = () => host.textContent ?? "";
const connection = (now: boolean) =>
  act(async () => {
    online = now;
    window.dispatchEvent(new Event(now ? "online" : "offline"));
  });
const pressAgain = () => act(async () => host.querySelectorAll("button")[1]?.click());

it("loads the page anew by itself for a file a deploy replaced, and once a minute at most", async () => {
  await open();
  expect(reload).toHaveBeenCalledTimes(1);
  act(() => root?.unmount());
  await open();
  expect(reload).toHaveBeenCalledTimes(1);
  expect(title()).toContain("error.screenLoadTitle");
  await pressAgain();
  expect(reload).toHaveBeenCalledTimes(2);
});

it("keeps the page offline, and loads it as the connection returns", async () => {
  online = false;
  answers.mockRejectedValue(new TypeError("Failed to fetch"));
  await open();
  expect(title()).toContain("error.screenLoadOfflineTitle");
  await pressAgain();
  expect(reload).not.toHaveBeenCalled();
  answers.mockResolvedValue({ ok: true });
  await connection(true);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("says that the server cannot be reached where the address does not answer", async () => {
  answers.mockResolvedValue({ ok: false });
  await open();
  expect(reload).not.toHaveBeenCalled();
  expect(title()).toContain("error.screenLoadSilentTitle");
});

it("leaves a file still on its way to come, and loads the page on the reader's press alone", async () => {
  await open({ late: true });
  expect(title()).toContain("error.screenLoadTitle");
  expect(answers).not.toHaveBeenCalled();
  expect(reload).not.toHaveBeenCalled();
  await pressAgain();
  expect(reload).toHaveBeenCalledTimes(1);
});

it("says of a late file that the connection is gone, and loads the page as it returns", async () => {
  await open({ late: true });
  await connection(false);
  expect(title()).toContain("error.screenLoadOfflineTitle");
  await connection(true);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("never loads the page by itself over input nobody saved", async () => {
  await open({}, () => {
    useUnsavedInput(true);
    return null;
  });
  expect(reload).not.toHaveBeenCalled();
  expect(title()).toContain("error.screenLoadTitle");
  await connection(false);
  await connection(true);
  expect(reload).not.toHaveBeenCalled();
  await pressAgain();
  expect(reload).toHaveBeenCalledTimes(1);
});

it("keeps a failed file from the router, which would load the page by itself", () => {
  const stop = holdFailedScreenLoads();
  const error = new TypeError("Failed to fetch dynamically imported module: https://console.example/assets/x.js");
  window.dispatchEvent(Object.assign(new Event("vite:preloadError"), { payload: error }));
  stop();
  expect(error.message.startsWith("Failed to fetch dynamically imported module")).toBe(false);
  expect(error.message).toContain("Failed to fetch dynamically imported module");
});
