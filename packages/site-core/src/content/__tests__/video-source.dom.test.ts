import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fileSource, loadYouTubeApi, vimeoSource, youtubeSource, type VideoSourceAdapter, type VideoSourceEvent, type VimeoPlayerLike, type VimeoPlayerOptions, type YouTubeApi, type YouTubePlayerLike, type YouTubePlayerOptions } from "../video-source";

/** The three sources the player drives: an uploaded file, a YouTube video and a Vimeo video. */

const counted = (adapter: VideoSourceAdapter, events: readonly VideoSourceEvent[]) => {
  const seen: VideoSourceEvent[] = [];
  for (const event of events) adapter.on(event, () => seen.push(event));
  return seen;
};
const settle = () => new Promise<void>((resolve) => queueMicrotask(resolve)).then(() => Promise.resolve());

let host: HTMLElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
});
afterEach(() => {
  host.remove();
  vi.useRealTimers();
});

describe("an uploaded file", () => {
  it("plays in a video element with no controls of its own and no way to save it", () => {
    const adapter = fileSource("/videos/course.mp4");
    adapter.load(host);
    const video = host.querySelector("video") as HTMLVideoElement;
    expect(video.getAttribute("src")).toBe("/videos/course.mp4");
    expect(video.controls).toBe(false);
    expect(video.playsInline).toBe(true);
    expect(video.disablePictureInPicture).toBe(true);
    expect(video.getAttribute("controlslist")).toBe("nodownload noplaybackrate");
    const menu = new MouseEvent("contextmenu", { cancelable: true, bubbles: true });
    video.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    adapter.destroy();
    expect(host.querySelector("video")).toBeNull();
  });

  it("reports the element's events under the player's names", () => {
    const adapter = fileSource("/videos/course.mp4");
    adapter.load(host);
    const seen = counted(adapter, ["time", "play", "pause", "ended", "rate", "error"]);
    const video = host.querySelector("video") as HTMLVideoElement;
    for (const name of ["timeupdate", "durationchange", "play", "pause", "ended", "ratechange", "error"]) video.dispatchEvent(new Event(name));
    expect(seen).toEqual(["time", "time", "play", "pause", "ended", "rate", "error"]);
    expect(Number.isNaN(adapter.duration())).toBe(true);
    adapter.seek(12);
    expect(adapter.position()).toBe(12);
    adapter.setRate(1);
    expect(adapter.rate()).toBe(1);
    adapter.setMuted(true);
    expect(video.muted).toBe(true);
  });
});

class FakeYouTubePlayer implements YouTubePlayerLike {
  static made: FakeYouTubePlayer[] = [];
  at = 0;
  length = 0;
  speed = 1;
  readonly calls: string[] = [];
  constructor(
    readonly element: HTMLElement,
    readonly options: YouTubePlayerOptions,
  ) {
    FakeYouTubePlayer.made.push(this);
  }
  playVideo() {
    this.calls.push("play");
  }
  pauseVideo() {
    this.calls.push("pause");
  }
  seekTo(seconds: number, allowSeekAhead: boolean) {
    this.calls.push(`seek ${String(seconds)} ${String(allowSeekAhead)}`);
    this.at = seconds;
  }
  mute() {
    this.calls.push("mute");
  }
  unMute() {
    this.calls.push("unmute");
  }
  getCurrentTime() {
    return this.at;
  }
  getDuration() {
    return this.length;
  }
  getPlaybackRate() {
    return this.speed;
  }
  setPlaybackRate(rate: number) {
    this.calls.push(`rate ${String(rate)}`);
  }
  destroy() {
    this.calls.push("destroy");
  }
}
const youtubeApi: YouTubeApi = { Player: FakeYouTubePlayer };

describe("a YouTube video", () => {
  beforeEach(() => {
    FakeYouTubePlayer.made = [];
  });

  it("is built without YouTube's own controls, keyboard, full screen and related videos", async () => {
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi));
    adapter.load(host);
    await settle();
    const player = FakeYouTubePlayer.made[0] as FakeYouTubePlayer;
    expect(host.contains(player.element)).toBe(true);
    expect(player.options.videoId).toBe("M7lc1UVf-VE");
    expect(player.options.playerVars).toEqual({ controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, origin: window.location.origin });
  });

  it("holds what was asked before it was ready and does it once ready", async () => {
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi));
    adapter.load(host);
    adapter.seek(30);
    adapter.setMuted(true);
    adapter.play();
    expect(Number.isNaN(adapter.duration())).toBe(true);
    await settle();
    const player = FakeYouTubePlayer.made[0] as FakeYouTubePlayer;
    expect(player.calls).toEqual([]);
    player.options.events.onReady();
    expect(player.calls).toEqual(["mute", "seek 30 true", "play"]);
  });

  it("reports the position every 250ms once ready and its states, rate and errors", async () => {
    vi.useFakeTimers();
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi));
    adapter.load(host);
    const seen = counted(adapter, ["time", "play", "pause", "ended", "rate", "error"]);
    await vi.advanceTimersByTimeAsync(0);
    const player = FakeYouTubePlayer.made[0] as FakeYouTubePlayer;
    player.options.events.onReady();
    vi.advanceTimersByTime(750);
    expect(seen).toEqual(["time", "time", "time"]);
    seen.length = 0;
    for (const data of [-1, 1, 3, 2, 5, 0]) player.options.events.onStateChange({ data });
    player.options.events.onPlaybackRateChange();
    player.options.events.onError({ data: 150 });
    expect(seen).toEqual(["play", "pause", "ended", "rate", "error"]);
    expect(Number.isNaN(adapter.duration())).toBe(true);
    player.length = 120;
    expect(adapter.duration()).toBe(120);
    adapter.setRate(1);
    expect(player.calls).toContain("rate 1");
    adapter.destroy();
    seen.length = 0;
    vi.advanceTimersByTime(1000);
    expect(seen).toEqual([]);
    expect(player.calls).toContain("destroy");
  });

  it("reports an error when the API cannot be loaded", async () => {
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.reject(new Error("blocked")));
    const seen = counted(adapter, ["error"]);
    adapter.load(host);
    await settle();
    expect(seen).toEqual(["error"]);
  });

  it("loads the IFrame API script once", async () => {
    const first = loadYouTubeApi();
    const second = loadYouTubeApi();
    expect(document.querySelectorAll('script[src="https://www.youtube.com/iframe_api"]')).toHaveLength(1);
    const api = { Player: FakeYouTubePlayer };
    (window as unknown as { YT: YouTubeApi }).YT = api;
    (window as unknown as { onYouTubeIframeAPIReady: () => void }).onYouTubeIframeAPIReady();
    await expect(first).resolves.toBe(api);
    await expect(second).resolves.toBe(api);
  });
});

class FakeVimeoPlayer implements VimeoPlayerLike {
  readonly calls: string[] = [];
  readonly listeners = new Map<string, (data: Record<string, number>) => void>();
  readonly on: VimeoPlayerLike["on"] = (event, listener) => {
    this.listeners.set(event, listener as (data: Record<string, number>) => void);
  };
  fire(event: string, data: Record<string, number> = {}) {
    this.listeners.get(event)?.(data);
  }
  play() {
    this.calls.push("play");
    return Promise.resolve();
  }
  pause() {
    this.calls.push("pause");
    return Promise.resolve();
  }
  setCurrentTime(seconds: number) {
    this.calls.push(`seek ${String(seconds)}`);
    return Promise.resolve(seconds);
  }
  setMuted(muted: boolean) {
    this.calls.push(`muted ${String(muted)}`);
    return Promise.resolve(muted);
  }
  setPlaybackRate(rate: number) {
    this.calls.push(`rate ${String(rate)}`);
    return Promise.resolve(rate);
  }
  destroy() {
    this.calls.push("destroy");
    return Promise.resolve();
  }
}

describe("a Vimeo video", () => {
  it("is built without Vimeo's controls and keyboard, by its id or its unlisted address", async () => {
    const made: VimeoPlayerOptions[] = [];
    const create = (_element: HTMLElement, options: VimeoPlayerOptions) => {
      made.push(options);
      return Promise.resolve(new FakeVimeoPlayer());
    };
    vimeoSource("76979871", undefined, create).load(host);
    vimeoSource("76979871", "8272103f6e", create).load(host);
    await settle();
    expect(made[0]).toEqual({ id: 76979871, controls: false, keyboard: false, playsinline: true, pip: false, speed: false });
    expect(made[1]).toEqual({ url: "https://player.vimeo.com/video/76979871?h=8272103f6e", controls: false, keyboard: false, playsinline: true, pip: false, speed: false });
  });

  it("reports the position, the length, the rate and the states from the SDK's events", async () => {
    const player = new FakeVimeoPlayer();
    const adapter = vimeoSource("76979871", undefined, () => Promise.resolve(player));
    adapter.load(host);
    adapter.seek(20);
    const seen = counted(adapter, ["time", "play", "pause", "ended", "rate", "error"]);
    await settle();
    expect(player.calls).toEqual(["seek 20"]);
    expect(Number.isNaN(adapter.duration())).toBe(true);
    player.fire("timeupdate", { seconds: 21, duration: 120 });
    expect(adapter.position()).toBe(21);
    expect(adapter.duration()).toBe(120);
    player.fire("seeked", { seconds: 80, duration: 120 });
    expect(adapter.position()).toBe(80);
    player.fire("play");
    player.fire("pause");
    player.fire("ended", { seconds: 120, duration: 120 });
    player.fire("playbackratechange", { playbackRate: 2 });
    expect(adapter.rate()).toBe(2);
    player.fire("error");
    expect(seen).toEqual(["time", "time", "play", "pause", "ended", "rate", "error"]);
    expect(adapter.position()).toBe(120);
    adapter.setRate(1);
    adapter.setMuted(true);
    adapter.destroy();
    expect(player.calls).toEqual(["seek 20", "rate 1", "muted true", "destroy"]);
  });
});
