import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { SiteVideoPlayer, type SiteVideoDataWait, type SiteVideoPlayerProps } from "../video-player";
import { YOUTUBE_API_WAIT_MS, type YouTubePlayerOptions } from "../video-source";

/**
 * A playing file whose data comes late or stops, over the real file source: the mark over the picture,
 * its words, and the end of a file that the product's rule gives up. The rule itself is the product's;
 * the one here shows a wait from its second answer on and gives up at the fifth without a new byte.
 */

const labels: SiteVideoPlayerProps["labels"] = {
  play: "Play",
  pause: "Pause",
  back10: "Back 10 seconds",
  forward10: "Forward 10 seconds",
  mute: "Mute",
  unmute: "Unmute",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  position: "Position",
  seekBlocked: "Only the watched part",
  waiting: "Loading the video",
};

interface Held extends SiteVideoDataWait {
  readonly count: number;
  readonly silent: number;
  readonly received: number;
}
const rule = vi.fn((held: SiteVideoDataWait | null, now: { waiting: boolean; received: number; at: number }): Held => {
  const last = held as Held | null;
  if (!now.waiting) return { count: 0, silent: 0, received: now.received, shown: false, stopped: false };
  const count = (last?.count ?? 0) + 1;
  const silent = last && last.received === now.received ? last.silent + 1 : 1;
  return { count, silent, received: now.received, shown: count >= 2, stopped: silent >= 5 };
});

/** What the browser says of the element, which jsdom does not play. */
const media = { paused: true, ended: false, readyState: 0, buffered: 0, at: 0 };
let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
beforeEach(() => {
  vi.useFakeTimers();
  rule.mockClear();
  Object.assign(media, { paused: true, ended: false, readyState: 0, buffered: 0, at: 0 });
  const proto = HTMLMediaElement.prototype;
  vi.spyOn(proto, "paused", "get").mockImplementation(() => media.paused);
  vi.spyOn(proto, "ended", "get").mockImplementation(() => media.ended);
  vi.spyOn(proto, "readyState", "get").mockImplementation(() => media.readyState);
  vi.spyOn(proto, "buffered", "get").mockImplementation(() => ({ length: media.buffered > 0 ? 1 : 0, start: () => 0, end: () => media.buffered }));
  vi.spyOn(proto, "currentTime", "get").mockImplementation(() => media.at);
  vi.spyOn(proto, "duration", "get").mockImplementation(() => (media.readyState > 0 ? 200 : Number.NaN));
  vi.spyOn(proto, "play").mockImplementation(function play(this: HTMLMediaElement) {
    media.paused = false;
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  vi.spyOn(proto, "pause").mockImplementation(function pause(this: HTMLMediaElement) {
    if (media.paused) return;
    media.paused = true;
    this.dispatchEvent(new Event("pause"));
  });
  vi.spyOn(proto, "load").mockImplementation(() => undefined);
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function draw(props: Partial<SiteVideoPlayerProps> = {}) {
  const calls = { onError: vi.fn(), onProgress: vi.fn() };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(SiteVideoPlayer, { source: { kind: "file", src: "/videos/course.mp4" }, restricted: true, labels, dataWait: rule, ...calls, ...props })));
  return calls;
}
const part = (slot: string) => host?.querySelector<HTMLElement>(`[data-slot="${slot}"]`) ?? null;
const video = () => host?.querySelector("video") as HTMLVideoElement;
const mark = () => part("site-video-player-wait");
const words = () => part("site-video-player-wait-text")?.textContent;
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const press = () => act(() => part("site-video-player-main")?.click());
const says = (event: string) => act(() => void video().dispatchEvent(new Event(event)));

describe("a playing file that waits for its data", () => {
  it("draws the mark over the picture and says it, once the rule shows the wait", () => {
    draw();
    expect(mark()).toBeNull();
    press();
    expect(mark()).toBeNull();
    pass(250);
    expect(mark()?.parentElement).toBe(part("site-video-player-stage"));
    expect(mark()?.getAttribute("aria-hidden")).toBe("true");
    expect(part("site-video-player-wait-text")?.getAttribute("role")).toBe("status");
    expect(words()).toBe("Loading the video");
    // The play cover is gone, and the button in the dock still offers the pause.
    expect(part("site-video-player-cover")).toBeNull();
    expect(part("site-video-player-main")?.getAttribute("aria-label")).toBe("Pause");
  });

  it("takes the mark away with the first report of the picture going on", () => {
    draw();
    press();
    pass(250);
    Object.assign(media, { readyState: 4, buffered: 40, at: 1 });
    says("timeupdate");
    expect(mark()).toBeNull();
    expect(words()).toBe("");
    pass(5_000);
    expect(mark()).toBeNull();
  });

  it("draws it again where the video runs out of data on its way", () => {
    draw();
    Object.assign(media, { readyState: 4, buffered: 40 });
    press();
    pass(2_000);
    expect(mark()).toBeNull();
    media.readyState = 2;
    says("waiting");
    pass(500);
    expect(mark()).not.toBeNull();
  });

  it("asks nothing and draws nothing while the video is paused", () => {
    draw();
    pass(5_000);
    expect(rule).not.toHaveBeenCalled();
    press();
    pass(250);
    press();
    expect(mark()).toBeNull();
    rule.mockClear();
    pass(5_000);
    expect(rule).not.toHaveBeenCalled();
  });

  it("starts the wait anew at each play, and hands the rule its own last answer", () => {
    draw();
    press();
    pass(250);
    press();
    press();
    expect(rule.mock.calls.at(-1)?.[0]).toBeNull();
    pass(250);
    expect(rule.mock.calls.at(-1)?.[0]).toEqual(rule.mock.results.at(-2)?.value);
  });
});

describe("a playing file whose data stopped", () => {
  it("ends as a playback that failed: paused, told once, at the place it stood", () => {
    const { onError, onProgress } = draw();
    Object.assign(media, { readyState: 4, buffered: 40 });
    press();
    media.at = 12;
    media.readyState = 2;
    pass(1_000);
    expect(onError).not.toHaveBeenCalled();
    pass(500);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(true);
    expect(media.paused).toBe(true);
    expect(onProgress.mock.calls.at(-1)?.[0]).toMatchObject({ positionSeconds: 12, playing: false });
    expect(mark()).toBeNull();
    pass(60_000);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("is not given up while bytes come, before the length is known too", () => {
    const { onError } = draw();
    press();
    for (let part = 0; part < 40; part += 1) {
      says("progress");
      pass(500);
    }
    expect(mark()).not.toBeNull();
    expect(onError).not.toHaveBeenCalled();
    // The part held grows without a report of its own.
    for (let part = 1; part < 40; part += 1) {
      media.buffered = part;
      pass(500);
    }
    expect(onError).not.toHaveBeenCalled();
  });

  it("is never judged without the product's rule", () => {
    const { onError } = draw({ dataWait: undefined });
    press();
    pass(120_000);
    expect(mark()).toBeNull();
    expect(onError).not.toHaveBeenCalled();
  });

  it("leaves nothing asking once the player is gone", () => {
    draw();
    press();
    act(() => root?.unmount());
    rule.mockClear();
    vi.advanceTimersByTime(5_000);
    expect(rule).not.toHaveBeenCalled();
  });
});

// The place of a YouTube video was black and wordless until its API and its frame had come, with a play
// button that did nothing meanwhile.
describe("a service's player that is still on its way", () => {
  const page = window as unknown as { YT?: unknown; onYouTubeIframeAPIReady: () => void };
  const opening = () => part("site-video-player-opening");
  const settle = () => act(async () => void (await vi.advanceTimersByTimeAsync(0)));
  const youtube = { source: { kind: "youtube", videoId: "abc" } } as const;
  afterEach(() => {
    delete page.YT;
    document.querySelectorAll('script[src*="youtube.com"]').forEach((script) => script.remove());
  });

  it("says that it waits, and ends as a video that failed where the API never comes", async () => {
    const { onError } = draw(youtube);
    expect(opening()?.textContent).toBe("Loading the video");
    expect(opening()?.getAttribute("aria-hidden")).toBe("true");
    expect(words()).toBe("Loading the video");
    await act(async () => void (await vi.advanceTimersByTimeAsync(YOUTUBE_API_WAIT_MS)));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(opening()).toBeNull();
    expect(words()).toBe("");
  });

  it("stands under the service's frame until its player can be driven", async () => {
    let built: YouTubePlayerOptions | undefined;
    draw(youtube);
    page.YT = {
      Player: class {
        constructor(_: HTMLElement, options: YouTubePlayerOptions) {
          built = options;
        }
        destroy() {}
        getCurrentTime = () => 0;
        getDuration = () => 60;
        getVideoUrl = () => "";
      },
    };
    page.onYouTubeIframeAPIReady();
    await settle();
    // The frame is there and paints nothing yet; it comes first in the stage, and the words lie under it.
    expect(opening()).not.toBeNull();
    expect(part("site-video-player-stage")?.firstElementChild).not.toBe(opening());
    act(() => built?.events.onReady());
    expect(opening()).toBeNull();
    expect(words()).toBe("");
  });

  it("is said of no file, which shows its cover from the start", () => {
    draw();
    expect(opening()).toBeNull();
    expect(part("site-video-player-cover")).not.toBeNull();
  });
});
