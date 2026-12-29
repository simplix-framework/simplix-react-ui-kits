import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createVimeoPlayer, fileSource, loadYouTubeApi, vimeoSource, youtubeSource, type VideoSourceAdapter, type VideoSourceEvent, type VimeoPlayerLike, type YouTubeApi, type YouTubePlayerLike, type YouTubePlayerOptions } from "../video-source";

/** The three sources the player drives: an uploaded file, a YouTube video and a Vimeo video. */

const vimeoSdk = vi.hoisted(() => ({ ready: () => Promise.resolve(), made: [] as unknown[] }));
vi.mock("@vimeo/player", () => ({
  default: class {
    constructor(readonly element: unknown) {
      vimeoSdk.made.push(element);
    }
    ready() {
      return vimeoSdk.ready();
    }
  },
}));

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
    expect(video.hasAttribute("aria-label")).toBe(false);
    fileSource("/videos/course.mp4", "Site safety").load(host);
    expect(host.querySelector("video")?.getAttribute("aria-label")).toBe("Site safety");
  });

  it("reports the element's events under the player's names", () => {
    const adapter = fileSource("/videos/course.mp4");
    adapter.load(host);
    const seen = counted(adapter, ["time", "play", "pause", "ended", "rate", "error", "rebase"]);
    const video = host.querySelector("video") as HTMLVideoElement;
    for (const name of ["timeupdate", "durationchange", "play", "pause", "ended", "ratechange", "error", "waiting", "seeking"]) video.dispatchEvent(new Event(name));
    // A stall and a move start the count again where the element stands: no time passes across them.
    expect(seen).toEqual(["time", "time", "play", "pause", "ended", "rate", "error", "rebase", "rebase"]);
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
  playing = "M7lc1UVf-VE";
  readonly calls: string[] = [];
  getVideoData?: () => { video_id: string } = () => ({ video_id: this.playing });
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
  cueVideoById(options: { videoId: string; startSeconds?: number }) {
    this.calls.push(`cue ${options.videoId} ${String(options.startSeconds)}`);
    // A cued video stands at 0 until it plays: the frame reports no position before that.
    this.at = 0;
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
  getVideoUrl() {
    return `https://www.youtube.com/watch?t=3&v=${this.playing}`;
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

  it.each([
    ["ko", { hl: "ko", cc_lang_pref: "ko" }],
    ["en-US", { hl: "en-US", cc_lang_pref: "en" }],
    ["ja", { hl: "ja", cc_lang_pref: "ja" }],
  ])("is told the language the screen is drawn in (%s), for its captions and its own words", async (lang, told) => {
    document.documentElement.lang = lang;
    try {
      youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi)).load(host);
      await settle();
      expect(FakeYouTubePlayer.made[0]?.options.playerVars).toMatchObject(told);
    } finally {
      document.documentElement.removeAttribute("lang");
    }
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

  // The IFrame API plays a video that has not started yet when it is sought (seekTo from the
  // unstarted or cued state), so a start asked without a play has to be cued.
  it("opens paused at a start asked without a play, cueing it rather than seeking", async () => {
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi));
    adapter.load(host);
    adapter.seek(30);
    await settle();
    const player = FakeYouTubePlayer.made[0] as FakeYouTubePlayer;
    player.options.events.onReady();
    expect(player.calls).toEqual(["cue M7lc1UVf-VE 30"]);
    expect(adapter.position()).toBe(30);
    adapter.play();
    expect(player.calls).toEqual(["cue M7lc1UVf-VE 30", "play"]);
  });

  it("cues a move made before the video first played, and seeks once it has played", async () => {
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi));
    adapter.load(host);
    await settle();
    const player = FakeYouTubePlayer.made[0] as FakeYouTubePlayer;
    player.options.events.onReady();
    adapter.seek(45);
    expect(player.calls).toEqual(["cue M7lc1UVf-VE 45"]);
    expect(adapter.position()).toBe(45);
    adapter.play();
    player.options.events.onStateChange({ data: 1 });
    player.at = 46;
    expect(adapter.position()).toBe(46);
    player.options.events.onStateChange({ data: 2 });
    adapter.seek(20);
    expect(player.calls).toEqual(["cue M7lc1UVf-VE 45", "play", "seek 20 true"]);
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

  it("stops and fails when the frame plays another video than its own", async () => {
    vi.useFakeTimers();
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi));
    adapter.load(host);
    const seen = counted(adapter, ["time", "play", "ended", "error"]);
    await vi.advanceTimersByTimeAsync(0);
    const player = FakeYouTubePlayer.made[0] as FakeYouTubePlayer;
    player.options.events.onReady();
    player.at = 40;
    player.length = 120;
    vi.advanceTimersByTime(250);
    expect(seen).toEqual(["time"]);
    player.playing = "otherVideo1";
    player.at = 3;
    player.length = 600;
    vi.advanceTimersByTime(250);
    expect(seen).toEqual(["time", "error"]);
    expect(player.calls).toContain("pause");
    expect(adapter.position()).toBe(40);
    expect(adapter.duration()).toBe(120);
    vi.advanceTimersByTime(1000);
    player.options.events.onStateChange({ data: 1 });
    player.options.events.onStateChange({ data: 0 });
    expect(seen).toEqual(["time", "error"]);
  });

  it("reads the video from its address where the frame gives no video data", async () => {
    vi.useFakeTimers();
    const adapter = youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi));
    adapter.load(host);
    const seen = counted(adapter, ["time", "ended", "error"]);
    await vi.advanceTimersByTimeAsync(0);
    const player = FakeYouTubePlayer.made[0] as FakeYouTubePlayer;
    player.getVideoData = undefined;
    player.options.events.onReady();
    vi.advanceTimersByTime(250);
    player.playing = "otherVideo1";
    player.options.events.onStateChange({ data: 0 });
    expect(seen).toEqual(["time", "error"]);
  });

  it("answers an API the page already loaded at once", async () => {
    const before = document.querySelectorAll("script").length;
    const api = { Player: FakeYouTubePlayer };
    (window as unknown as { YT: YouTubeApi }).YT = api;
    await expect(loadYouTubeApi()).resolves.toBe(api);
    expect(document.querySelectorAll("script")).toHaveLength(before);
  });

  it("loads the IFrame API script once", async () => {
    delete (window as unknown as { YT?: YouTubeApi }).YT;
    const first = loadYouTubeApi();
    const second = loadYouTubeApi();
    expect(document.querySelectorAll('script[src="https://www.youtube.com/iframe_api"]')).toHaveLength(1);
    const api = { Player: FakeYouTubePlayer };
    (window as unknown as { YT: YouTubeApi }).YT = api;
    (window as unknown as { onYouTubeIframeAPIReady: () => void }).onYouTubeIframeAPIReady();
    await expect(first).resolves.toBe(api);
    await expect(second).resolves.toBe(api);
  });

  // The script a page adds only adds a second one, and nothing says that the second never came: the player
  // stood empty with no words until the page was loaded again.
  describe("an API whose second script never comes", () => {
    const ADDED = 'script[src="https://www.youtube.com/iframe_api"]';
    const page = window as unknown as { YT?: unknown; onYouTubeIframeAPIReady: () => void };
    const added = () => document.querySelectorAll<HTMLScriptElement>(ADDED);

    /** The module as a page that just opened holds it, with the first script added and run. */
    async function halfLoaded() {
      vi.useFakeTimers();
      vi.resetModules();
      added().forEach((script) => script.remove());
      delete page.YT;
      const module = await import("../video-source");
      const adapter = module.youtubeSource("M7lc1UVf-VE");
      const seen = counted(adapter, ["error"]);
      adapter.load(host);
      page.YT = { loading: 1 };
      added()[0]?.dispatchEvent(new Event("load"));
      return { module, seen };
    }

    it("is reported as an error, and the next player adds the script to a page it runs on again", async () => {
      const { module, seen } = await halfLoaded();
      await vi.advanceTimersByTimeAsync(module.YOUTUBE_API_WAIT_MS - 1);
      expect(seen).toEqual([]);
      await vi.advanceTimersByTimeAsync(1);
      expect(seen).toEqual(["error"]);
      expect(added()).toHaveLength(0);
      expect(page.YT).toBeUndefined();

      const again = module.loadYouTubeApi();
      expect(added()).toHaveLength(1);
      const api = { Player: FakeYouTubePlayer };
      page.YT = api;
      page.onYouTubeIframeAPIReady();
      await expect(again).resolves.toBe(api);
    });

    it("is answered to the next player at once where it came after all", async () => {
      const { module, seen } = await halfLoaded();
      await vi.advanceTimersByTimeAsync(module.YOUTUBE_API_WAIT_MS);
      expect(seen).toEqual(["error"]);
      const api = { Player: FakeYouTubePlayer };
      page.YT = api;
      page.onYouTubeIframeAPIReady();
      await expect(module.loadYouTubeApi()).resolves.toBe(api);
      expect(added()).toHaveLength(0);
    });

    it("is not given up once it came in time", async () => {
      const { module, seen } = await halfLoaded();
      page.YT = { Player: FakeYouTubePlayer };
      page.onYouTubeIframeAPIReady();
      await vi.advanceTimersByTimeAsync(module.YOUTUBE_API_WAIT_MS * 2);
      expect(seen).toEqual([]);
      expect(FakeYouTubePlayer.made).toHaveLength(1);
    });
  });
});

class FakeVimeoPlayer implements VimeoPlayerLike {
  length = 0;
  readonly calls: string[] = [];
  readonly listeners = new Map<string, (data: Record<string, unknown>) => void>();
  readonly on: VimeoPlayerLike["on"] = (event, listener) => {
    this.listeners.set(event, listener as (data: Record<string, unknown>) => void);
  };
  fire(event: string, data: Record<string, unknown> = {}) {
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
  getDuration() {
    return Promise.resolve(this.length);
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
  it("builds the player's frame itself, without Vimeo's controls and keyboard, by its id or its unlisted address", async () => {
    const frames: HTMLIFrameElement[] = [];
    const create = (frame: HTMLIFrameElement) => {
      frames.push(frame);
      return Promise.resolve(new FakeVimeoPlayer());
    };
    vimeoSource("76979871", undefined, create).load(host);
    vimeoSource("76979871", "8272103f6e", create).load(host);
    await settle();
    // The SDK is handed the frame, so it asks no oEmbed address of vimeo.com (which a page's connect-src refuses).
    const sources = frames.map((frame) => new URL(frame.src));
    expect(sources.map((url) => url.origin + url.pathname)).toEqual([
      "https://player.vimeo.com/video/76979871",
      "https://player.vimeo.com/video/76979871",
    ]);
    expect(sources[0].searchParams.get("h")).toBeNull();
    expect(sources[1].searchParams.get("h")).toBe("8272103f6e");
    for (const url of sources) {
      for (const [name, value] of [["controls", "0"], ["keyboard", "0"], ["playsinline", "1"], ["pip", "0"], ["speed", "0"]]) {
        expect(url.searchParams.get(name)).toBe(value);
      }
    }
    expect(frames.every((frame) => host.contains(frame))).toBe(true);
  });

  it("names its frame by the video, and by the service while no name is given", async () => {
    const frames: HTMLIFrameElement[] = [];
    const create = (frame: HTMLIFrameElement) => {
      frames.push(frame);
      return Promise.resolve(new FakeVimeoPlayer());
    };
    vimeoSource("76979871", undefined, create, "안전 교육").load(host);
    vimeoSource("76979871", undefined, create).load(host);
    await settle();
    expect(frames.map((frame) => frame.title)).toEqual(["안전 교육", "Vimeo"]);
  });

  it("allows the frame what a protected video needs, so the SDK never reloads it and drops the player's listeners", async () => {
    const frames: HTMLIFrameElement[] = [];
    vimeoSource("76979871", undefined, (frame) => {
      frames.push(frame);
      return Promise.resolve(new FakeVimeoPlayer());
    }).load(host);
    await settle();
    // @vimeo/player 2.30.4 answers a frame's `drminitfailed` by adding `encrypted-media` to an `allow`
    // that lacks it and setting `forcereload=drm` on its address: the frame loads again and forgets
    // every event the player had asked it for.
    const allowed = (frames[0].getAttribute("allow") ?? "").split(";").map((token) => token.trim());
    expect(allowed).toEqual(["autoplay", "fullscreen", "encrypted-media"]);
    expect(frames[0].src).toMatch(/^https:\/\/player\.vimeo\.com\/video\/\d+/);
  });

  it("hands the SDK the frame and answers the player once it is ready, or the refusal of ready", async () => {
    const frame = document.createElement("iframe");
    vimeoSdk.made = [];
    vimeoSdk.ready = () => Promise.resolve();
    await expect(createVimeoPlayer(frame)).resolves.toBeDefined();
    expect(vimeoSdk.made).toEqual([frame]);
    vimeoSdk.ready = () => Promise.reject(new Error("TypeError: Failed to fetch"));
    await expect(createVimeoPlayer(frame)).rejects.toThrow("Failed to fetch");
  });

  it("reports an error when the player never gets ready", async () => {
    const adapter = vimeoSource("76979871", undefined, () => Promise.reject(new Error("ready rejected")));
    const seen = counted(adapter, ["error"]);
    adapter.load(host);
    await settle();
    expect(seen).toEqual(["error"]);
  });

  it("reads the length as soon as the player is built", async () => {
    const player = new FakeVimeoPlayer();
    player.length = 300;
    const adapter = vimeoSource("76979871", undefined, () => Promise.resolve(player));
    const seen = counted(adapter, ["time"]);
    adapter.load(host);
    await settle();
    await settle();
    expect(adapter.duration()).toBe(300);
    expect(seen).toEqual(["time"]);
  });

  it("reports the position, the length, the rate and the states from the SDK's events", async () => {
    const player = new FakeVimeoPlayer();
    const adapter = vimeoSource("76979871", undefined, () => Promise.resolve(player));
    adapter.load(host);
    adapter.seek(20);
    const seen = counted(adapter, ["time", "play", "pause", "ended", "rate", "error", "rebase"]);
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
    // A move made in Vimeo's frame starts the count again where it landed, then reports the position.
    expect(seen).toEqual(["time", "rebase", "time", "play", "pause", "ended", "rate", "error"]);
    expect(adapter.position()).toBe(120);
    adapter.setRate(1);
    adapter.setMuted(true);
    adapter.destroy();
    expect(player.calls).toEqual(["seek 20", "rate 1", "muted true", "destroy"]);
  });

  // Vimeo reports the refusal of a command as the player's own `error`, with the command beside it.
  it("does not take a refused command for a failed video", async () => {
    const player = new FakeVimeoPlayer();
    const adapter = vimeoSource("76979871", undefined, () => Promise.resolve(player));
    adapter.load(host);
    const seen = counted(adapter, ["error"]);
    await settle();
    player.fire("error", { method: "play", name: "NotAllowedError", message: "play() can only be initiated by a user gesture." });
    player.fire("error", { method: "play", name: "AbortError", message: "The play() request was interrupted by a call to pause()." });
    player.fire("error", { method: "setCurrentTime", name: "RangeError", message: "The time was out of range." });
    player.fire("error", { method: "setVolume", name: "Error", message: "The volume cannot be set." });
    expect(seen).toEqual([]);
  });

  it("reports a video that may not be shown, or cannot be played, whichever command met it", async () => {
    const player = new FakeVimeoPlayer();
    const adapter = vimeoSource("76979871", undefined, () => Promise.resolve(player));
    adapter.load(host);
    const seen = counted(adapter, ["error"]);
    await settle();
    player.fire("error", { method: "getDuration", name: "PrivacyError", message: "This video is private." });
    player.fire("error", { method: "play", name: "PasswordError", message: "This video needs a password." });
    player.fire("error", { method: "play", name: "Error", message: "The video cannot be played." });
    player.fire("error", { name: "Error", message: "The video stopped." });
    expect(seen).toEqual(["error", "error", "error", "error"]);
  });
});

describe("where a source puts its element", () => {
  // The player draws a paused file's play cover in the same element before the source loads. What
  // comes later in the element is painted over what comes earlier, so the video comes first.
  const sources: ReadonlyArray<readonly [string, () => VideoSourceAdapter]> = [
    ["an uploaded file", () => fileSource("/videos/course.mp4")],
    ["a YouTube video", () => youtubeSource("M7lc1UVf-VE", () => Promise.resolve(youtubeApi))],
    ["a Vimeo video", () => vimeoSource("76979871", undefined, () => Promise.resolve(new FakeVimeoPlayer()))],
  ];

  it.each(sources)("%s goes before what the element already holds", async (_name, make) => {
    const drawnFirst = document.createElement("button");
    host.append(drawnFirst);
    const adapter = make();
    adapter.load(host);
    await settle();
    expect(host.children).toHaveLength(2);
    expect(host.lastElementChild).toBe(drawnFirst);
    adapter.destroy();
    expect(Array.from(host.children)).toEqual([drawnFirst]);
  });
});
