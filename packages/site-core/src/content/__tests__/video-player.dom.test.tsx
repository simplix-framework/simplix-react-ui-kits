import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createVideoSource, type VideoSourceAdapter, type VideoSourceEvent } from "../video-source";
import { SiteVideoPlayer, type SiteVideoPlayerProps } from "../video-player";
import { siteVideoPlayerButtonStyle, siteVideoPlayerDockStyle, siteVideoPlayerGaugeRowStyle, siteVideoPlayerGaugeStyle, siteVideoPlayerGroupStyle, siteVideoPlayerMainStyle, siteVideoPlayerScrubStyle, siteVideoPlayerTimeStyle, siteVideoPlayerTipStyle, siteVideoPlayerTotalStyle } from "../video-player.style";

/**
 * The course video player over a fake source: the one gauge, the number at its end, the moves held
 * to what was watched, the rate held at 1, the pause when the page is hidden and the end that counts
 * only when it was watched to.
 */

class FakeSource implements VideoSourceAdapter {
  at = 0;
  length = Number.NaN;
  speed = 1;
  readonly listeners = new Map<VideoSourceEvent, Set<() => void>>();
  readonly load = vi.fn();
  readonly play = vi.fn();
  readonly pause = vi.fn();
  readonly seek = vi.fn((seconds: number) => {
    this.at = seconds;
  });
  readonly setMuted = vi.fn();
  readonly setRate = vi.fn((rate: 1) => {
    this.speed = rate;
  });
  readonly destroy = vi.fn();
  position() {
    return this.at;
  }
  duration() {
    return this.length;
  }
  rate() {
    return this.speed;
  }
  on(event: VideoSourceEvent, listener: () => void) {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener);
    this.listeners.set(event, set);
    return () => set.delete(listener);
  }
  emit(event: VideoSourceEvent) {
    act(() => {
      for (const listener of this.listeners.get(event) ?? []) listener();
    });
  }
  /** Plays to `position` after `seconds` of real time, then reports it. */
  tick(position: number, seconds: number) {
    vi.advanceTimersByTime(seconds * 1000);
    this.at = position;
    this.emit("time");
  }
}

const sources = vi.hoisted(() => ({ next: undefined as unknown, made: [] as unknown[] }));
vi.mock("../video-source", () => ({
  createVideoSource: vi.fn(() => {
    sources.made.push(sources.next);
    return sources.next;
  }),
}));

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
};

let root: Root | undefined;
let host: HTMLElement | undefined;
let source: FakeSource;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
  source = new FakeSource();
  sources.next = source;
  sources.made = [];
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.useRealTimers();
});

function draw(props: Partial<SiteVideoPlayerProps> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const all: SiteVideoPlayerProps = { source: { kind: "file", src: "/videos/course.mp4" }, restricted: true, labels, ...props };
  act(() => root?.render(createElement(SiteVideoPlayer, all)));
}

const slot = (name: string) => host?.querySelector<HTMLElement>(`[data-slot="${name}"]`) ?? null;
const button = (label: string) => host?.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`) ?? null;
const gauge = () => slot("site-video-player-gauge") as HTMLElement;
const press = (label: string) => act(() => button(label)?.click());
const key = (name: string) => act(() => gauge().dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true })));

/** A press and release on the gauge at the share `share` of a track 600px wide. */
function pressGauge(share: number) {
  const track = slot("site-video-player-track") as HTMLElement;
  track.getBoundingClientRect = () => ({ left: 0, width: 600, top: 0, height: 6, right: 600, bottom: 6, x: 0, y: 0, toJSON: () => ({}) });
  const line = gauge();
  line.setPointerCapture = () => undefined;
  line.releasePointerCapture = () => undefined;
  line.hasPointerCapture = () => true;
  const at = { clientX: share * 600, button: 0, pointerId: 1, bubbles: true };
  act(() => {
    gauge().dispatchEvent(new PointerEvent("pointerdown", at));
    gauge().dispatchEvent(new PointerEvent("pointerup", at));
  });
}

/** Opens a 600-second video at `position` with `watched` seconds counted. */
function opened(watched: number, position: number, props: Partial<SiteVideoPlayerProps> = {}) {
  source.length = 600;
  draw({ watchedSeconds: watched, startSeconds: position, ...props });
  source.at = position;
  source.emit("time");
}

describe("the course video player", () => {
  it("gaugeShowsSeenAndPosition", () => {
    opened(186, 60);
    expect(slot("site-video-player-seen")?.style.width).toBe("31%");
    expect(slot("site-video-player-played")?.style.width).toBe("10%");
    expect(slot("site-video-player-knob")?.style.left).toBe("10%");
    expect(gauge().getAttribute("role")).toBe("slider");
    expect(gauge().getAttribute("aria-label")).toBe("Position");
    expect(gauge().getAttribute("aria-valuenow")).toBe("60");
    expect(gauge().getAttribute("aria-valuemax")).toBe("600");
    expect(slot("site-video-player-time")?.textContent).toBe("1:00");
    expect(slot("site-video-player-total")?.textContent).toBe("10:00");
  });

  it("percentLabelAtGaugeEnd", () => {
    opened(186, 60);
    const percent = slot("site-video-player-percent");
    expect(percent?.textContent).toBe("31%");
    // The share is the last of the gauge's line, after the length.
    expect(percent?.nextElementSibling).toBeNull();
    expect(gauge()!.compareDocumentPosition(percent!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(host?.textContent).not.toContain("진도");
  });

  it("seekPastWatchedStopsAtWatchedAndTellsBlocked", () => {
    const onSeekBlocked = vi.fn();
    opened(100, 50, { onSeekBlocked });
    pressGauge(0.5);
    expect(source.seek).toHaveBeenLastCalledWith(100);
    expect(onSeekBlocked).toHaveBeenCalledTimes(1);
    expect(slot("site-video-player-tip")?.textContent).toBe("Only the watched part");
    act(() => vi.advanceTimersByTime(1800));
    expect(slot("site-video-player-tip")?.textContent).toBe("");
    pressGauge(0.1);
    expect(source.seek).toHaveBeenLastCalledWith(60);
    expect(onSeekBlocked).toHaveBeenCalledTimes(1);
  });

  it("forwardButtonDisabledAtWatchedEdge", () => {
    opened(100, 100);
    expect(button("Forward 10 seconds")?.disabled).toBe(true);
    press("Back 10 seconds");
    expect(source.seek).toHaveBeenLastCalledWith(90);
    expect(button("Forward 10 seconds")?.disabled).toBe(false);
    press("Forward 10 seconds");
    expect(source.seek).toHaveBeenLastCalledWith(100);
    expect(button("Forward 10 seconds")?.disabled).toBe(true);
  });

  it("rateOtherThanOneIsReset", () => {
    opened(100, 50);
    source.speed = 2;
    source.emit("rate");
    expect(source.setRate).toHaveBeenCalledWith(1);
  });

  it("unrestrictedHasNoPercentAndSeeksFreely", () => {
    const onSeekBlocked = vi.fn();
    opened(100, 100, { restricted: false, onSeekBlocked });
    expect(slot("site-video-player-percent")).toBeNull();
    expect(slot("site-video-player-seen")?.style.width).toBe("100%");
    expect(button("Forward 10 seconds")?.disabled).toBe(false);
    pressGauge(0.5);
    expect(source.seek).toHaveBeenLastCalledWith(300);
    expect(onSeekBlocked).not.toHaveBeenCalled();
    source.speed = 2;
    source.emit("rate");
    expect(source.setRate).not.toHaveBeenCalled();
  });

  it("pausesWhenPageHidden", () => {
    opened(100, 50);
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(source.pause).toHaveBeenCalledTimes(1);
    hidden.mockRestore();
  });

  it("unknownDurationShowsZero", () => {
    const onProgress = vi.fn();
    draw({ watchedSeconds: 30, onProgress });
    source.at = 0;
    source.emit("time");
    expect(slot("site-video-player-percent")?.textContent).toBe("0%");
    expect(slot("site-video-player-seen")?.style.width).toBe("0%");
    expect(slot("site-video-player-played")?.style.width).toBe("0%");
    expect(slot("site-video-player-time")?.textContent).toBe("0:00");
    expect(slot("site-video-player-total")?.textContent).toBe("0:00");
    expect(onProgress).toHaveBeenLastCalledWith({ watchedSeconds: 30, positionSeconds: 0, durationSeconds: 0, percent: 0, playing: false });
    pressGauge(0.9);
    expect(source.seek).not.toHaveBeenCalled();
  });

  it("endedOnlyWhenWatchedToEnd", () => {
    const onEnded = vi.fn();
    opened(0, 0, { onEnded });
    source.emit("play");
    for (let at = 10; at <= 600; at += 10) source.tick(at, 10);
    source.emit("ended");
    expect(onEnded).toHaveBeenCalledTimes(1);
  });

  it("endedAfterAJumpIsNotCounted", () => {
    const onEnded = vi.fn();
    const onSeekBlocked = vi.fn();
    opened(5, 5, { onEnded, onSeekBlocked });
    source.emit("play");
    source.tick(600, 1);
    expect(source.seek).toHaveBeenLastCalledWith(5);
    expect(onSeekBlocked).toHaveBeenCalledTimes(1);
    source.at = 600;
    source.emit("ended");
    expect(onEnded).not.toHaveBeenCalled();
  });

  it("movesByArrowRightOnlyWithinWhatWasWatched", () => {
    const onSeekBlocked = vi.fn();
    opened(100, 90, { onSeekBlocked });
    key("ArrowRight");
    expect(source.seek).toHaveBeenLastCalledWith(95);
    key("ArrowRight");
    expect(source.seek).toHaveBeenLastCalledWith(100);
    key("ArrowRight");
    expect(source.seek).toHaveBeenLastCalledWith(100);
    expect(onSeekBlocked).toHaveBeenCalledTimes(1);
    key("ArrowLeft");
    expect(source.seek).toHaveBeenLastCalledWith(95);
  });

  it("opensNoFurtherThanWatchedWhileRestricted", () => {
    source.length = 600;
    draw({ watchedSeconds: 40, startSeconds: 200 });
    expect(source.seek).toHaveBeenCalledWith(40);
  });

  it("raisesWhatWasWatchedToTheStoredShareOnceTheLengthIsKnown", () => {
    const onProgress = vi.fn();
    draw({ watchedSeconds: 30, storedPercent: 40, onProgress });
    expect(source.seek).not.toHaveBeenCalled();
    source.length = 200;
    source.emit("time");
    // 40% of 200 seconds is further than the 30 seconds counted: the player opens there.
    expect(source.seek).toHaveBeenLastCalledWith(80);
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ watchedSeconds: 80, positionSeconds: 80, percent: 40 }));
    pressGauge(0.5);
    expect(source.seek).toHaveBeenLastCalledWith(80);
  });

  it("keepsTheFurtherOfTheCountedSecondsAndTheStoredShare", () => {
    draw({ watchedSeconds: 125, storedPercent: 40 });
    source.length = 200;
    source.emit("time");
    expect(source.seek).toHaveBeenLastCalledWith(125);
    expect(slot("site-video-player-percent")?.textContent).toBe("62%");
  });

  it("opensAtTheBeginningWhenTheStoredShareReachesTheEnd", () => {
    draw({ storedPercent: 100 });
    source.length = 200;
    source.emit("time");
    expect(source.seek).not.toHaveBeenCalled();
    expect(slot("site-video-player-percent")?.textContent).toBe("100%");
  });

  it("opensAtTheAskedSecondWithAStoredShare", () => {
    draw({ watchedSeconds: 50, startSeconds: 30, storedPercent: 40 });
    expect(source.seek).toHaveBeenLastCalledWith(30);
    source.length = 200;
    source.emit("time");
    // The stored share is counted, the asked start stands.
    expect(source.seek).toHaveBeenCalledTimes(1);
    expect(slot("site-video-player-percent")?.textContent).toBe("40%");
  });

  it("tellsAnErrorWithWhetherItWasPlaying", () => {
    const onError = vi.fn();
    opened(100, 50, { onError });
    source.emit("play");
    source.emit("error");
    expect(onError).toHaveBeenCalledWith(true);
    source.emit("error");
    expect(onError).toHaveBeenLastCalledWith(false);
  });

  it("playsPausesAndMutesThroughTheDock", () => {
    opened(100, 50);
    press("Play");
    expect(source.play).toHaveBeenCalled();
    source.emit("play");
    expect(button("Pause")).not.toBeNull();
    press("Pause");
    expect(source.pause).toHaveBeenCalled();
    press("Mute");
    expect(source.setMuted).toHaveBeenLastCalledWith(true);
    expect(button("Unmute")).not.toBeNull();
  });

  it("aJumpMadeWhilePausedIsNotCredited", () => {
    const onProgress = vi.fn();
    const onSeekBlocked = vi.fn();
    opened(100, 100, { onProgress, onSeekBlocked });
    source.emit("play");
    source.emit("pause");
    act(() => vi.advanceTimersByTime(60_000));
    source.at = 160;
    source.emit("time");
    expect(source.seek).toHaveBeenLastCalledWith(100);
    expect(onSeekBlocked).toHaveBeenCalledTimes(1);
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ watchedSeconds: 100, positionSeconds: 100 }));
  });

  it("endedAfterAJumpWhilePausedIsNotCounted", () => {
    const onEnded = vi.fn();
    opened(590, 590, { onEnded });
    source.emit("play");
    source.emit("pause");
    act(() => vi.advanceTimersByTime(60_000));
    source.at = 600;
    source.emit("time");
    source.at = 600;
    source.emit("ended");
    expect(onEnded).not.toHaveBeenCalled();
  });

  it("aJumpBeforePlayIsHeldBack", () => {
    const onProgress = vi.fn();
    opened(100, 100, { onProgress });
    act(() => vi.advanceTimersByTime(60_000));
    source.at = 160;
    source.emit("play");
    source.tick(160.25, 0.25);
    expect(source.seek).toHaveBeenLastCalledWith(100);
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ watchedSeconds: 100 }));
  });

  it("takesPressesOnALineAtLeast44pxTall", () => {
    // The gauge element itself is 44px tall (size 11) at every width, so its own box is the touch zone
    // a measurement reads; margins of 10px take it to the 24px row of the mock-up, reaching above and
    // below the thin gauge row on a narrow player.
    const classes = siteVideoPlayerGaugeStyle.base.split(" ");
    expect(classes).toContain("h-11");
    expect(classes).toContain("-my-2.5");
    expect(siteVideoPlayerGaugeStyle.base).not.toMatch(/@max-page-narrow\/player:(-?my-|h-)/);
    expect(siteVideoPlayerGaugeStyle.base).not.toContain("before:h-11");
  });

  it("ordersTheDockAsOneRow: play, the 10-second buttons, the position, the gauge, the length, the share, sound and full screen", () => {
    const enabled = Object.getOwnPropertyDescriptor(document, "fullscreenEnabled");
    Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true });
    try {
      opened(186, 60);
      const dock = slot("site-video-player-dock") as HTMLElement;
      const parts = [...dock.querySelectorAll<HTMLElement>("button, [role=slider], [data-slot='site-video-player-time'], [data-slot='site-video-player-total'], [data-slot='site-video-player-percent']")].map(
        (part) => part.getAttribute("aria-label") ?? part.dataset.slot,
      );
      expect(parts).toEqual(["Play", "Back 10 seconds", "Forward 10 seconds", "site-video-player-time", "Position", "site-video-player-total", "site-video-player-percent", "Mute", "Full screen"]);
      // The dock's children are the three blocks of the row, the gauge's in the middle.
      expect([...dock.children].map((child) => (child as HTMLElement).dataset.slot)).toEqual([
        "site-video-player-group",
        "site-video-player-gauge-row",
        "site-video-player-group",
      ]);
    } finally {
      if (enabled) Object.defineProperty(document, "fullscreenEnabled", enabled);
      else delete (document as { fullscreenEnabled?: unknown }).fullscreenEnabled;
    }
  });

  it("never cuts a time: neither shrinks or ends in an ellipsis, and the gauge takes what they leave", () => {
    for (const style of [siteVideoPlayerTimeStyle, siteVideoPlayerTotalStyle]) {
      expect(style.base.split(" ")).toEqual(expect.arrayContaining(["shrink-0", "whitespace-nowrap", "tabular-nums"]));
      expect(style.base).not.toMatch(/truncate|text-ellipsis|overflow-hidden/);
    }
    expect(siteVideoPlayerScrubStyle.base.split(" ")).toEqual(expect.arrayContaining(["min-w-0", "flex-1"]));
  });

  it("hands its source the name of the video", () => {
    draw({ title: "Site safety" });
    expect(vi.mocked(createVideoSource)).toHaveBeenLastCalledWith(expect.anything(), "Site safety");
  });

  it("keepsOneRowAboveTheNarrowTierAndTwoBelow", () => {
    const narrow = (classes: string) => classes.split(" ").filter((name) => name.startsWith("@max-page-narrow/player:")).map((name) => name.slice("@max-page-narrow/player:".length));
    const dock = siteVideoPlayerDockStyle.base.split(" ");
    // One row: a flex row that does not wrap, its height the 44px buttons and 4px above and below.
    expect(dock).toEqual(expect.arrayContaining(["flex", "items-center", "py-1"]));
    expect(dock).not.toContain("flex-col");
    expect(dock).not.toContain("flex-wrap");
    // The gauge row takes the free width in the one row.
    expect(siteVideoPlayerGaugeRowStyle.base.split(" ")).toContain("flex-1");
    // Below the tier the dock wraps, and the gauge row goes first over the whole width.
    expect(narrow(siteVideoPlayerDockStyle.base)).toEqual(expect.arrayContaining(["flex-wrap", "gap-y-0"]));
    expect(narrow(siteVideoPlayerGaugeRowStyle.base)).toEqual(expect.arrayContaining(["order-first", "basis-full"]));
    // The play group then takes the rest of the button row, so sound and full screen stand at its end.
    // It grows from its own width: a basis of zero would let it stand beside the gauge, outside the frame.
    expect(narrow(siteVideoPlayerGroupStyle.variants.place.lead)).toContain("grow");
    expect(narrow(siteVideoPlayerGroupStyle.variants.place.lead)).not.toContain("flex-1");
    expect(siteVideoPlayerGroupStyle.variants.place.end.split(" ")).toContain("justify-end");
  });

  it("keepsEveryShapeInsideTheDock: padding as wide as the frame's corner radius, and the play disc smaller than its touch target", () => {
    const narrow = (classes: string) => classes.split(" ").filter((name) => name.startsWith("@max-page-narrow/player:")).map((name) => name.slice("@max-page-narrow/player:".length));
    // 16px sides beside the 16px corners, 12px beside the narrow frame's 12px corners, and a bottom pad under the button row.
    expect(siteVideoPlayerDockStyle.base.split(" ")).toContain("px-4");
    expect(narrow(siteVideoPlayerDockStyle.base)).toEqual(expect.arrayContaining(["px-(--site-radius-xl)", "gap-x-0", "pt-2.5", "pb-1"]));
    // Every button is 44px at the usual type size, grows with a larger one only as far as the five of the narrow
    // row fit beside each other in the player's width, and is never smaller than the 44px a finger needs.
    const side = "size-[clamp(44px,calc((100cqw-3rem)/5),2.75rem)]";
    // The play button takes presses on the whole of it and draws a disc of 9/11 in its middle (36px of 44px).
    const main = siteVideoPlayerMainStyle.base.split(" ");
    expect(main).toEqual(expect.arrayContaining([side, "bg-transparent", "before:absolute", "before:inset-1/11", "before:bg-(--site-player-main)", "z-1"]));
    // Every other button stands over the gauge's touch box where they meet.
    expect(siteVideoPlayerButtonStyle.base.split(" ")).toEqual(expect.arrayContaining([side, "z-1", "relative"]));
  });

  it("aMoveDuringAStallIsNotCredited", () => {
    const onProgress = vi.fn();
    opened(100, 100, { onProgress });
    source.emit("play");
    // The element stalls for 20 seconds, and the position is moved by 20 seconds meanwhile.
    act(() => vi.advanceTimersByTime(20_000));
    source.at = 120;
    source.emit("rebase");
    source.emit("time");
    expect(source.seek).toHaveBeenLastCalledWith(100);
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ watchedSeconds: 100 }));
  });

  it("announcesTheTipOutsideTheSlider", () => {
    opened(100, 50);
    const tip = slot("site-video-player-tip");
    expect(tip?.getAttribute("role")).toBe("status");
    expect(gauge().contains(tip)).toBe(false);
  });

  // Centred on the edge, a tip longer than the gauge was cut by the player's side: 「You can only move within…」 at 390px.
  it("keepsTheTipInsideTheGaugeAtEveryShare", () => {
    opened(100, 50);
    expect((slot("site-video-player-scrub") as HTMLElement).style.getPropertyValue("--video-player-tip-at")).toMatch(/^[\d.]+%$/);
    const classes = siteVideoPlayerTipStyle.base.split(" ");
    for (const name of ["left-(--video-player-tip-at)", "-translate-x-(--video-player-tip-at)", "w-max", "max-w-full"]) expect(classes).toContain(name);
    expect(siteVideoPlayerTipStyle.base).not.toMatch(/whitespace-nowrap|-translate-x-1\/2|left-\[/);
  });

  it("clearsTheTipWhenTheVideoChanges", () => {
    opened(100, 50);
    key("End");
    expect(slot("site-video-player-tip")?.textContent).toBe("Only the watched part");
    source = new FakeSource();
    sources.next = source;
    const all: SiteVideoPlayerProps = { source: { kind: "file", src: "/videos/other.mp4" }, restricted: true, labels };
    act(() => root?.render(createElement(SiteVideoPlayer, all)));
    expect(slot("site-video-player-tip")?.textContent).toBe("");
  });

  it("keepsARefusedFullScreenQuiet", async () => {
    const enabled = Object.getOwnPropertyDescriptor(document, "fullscreenEnabled");
    Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true });
    // A plain function: a mock function would settle the promise it returns itself. A rejection
    // left unhandled fails the run.
    let requests = 0;
    const request = () => {
      requests += 1;
      return Promise.reject(new Error("refused"));
    };
    (HTMLElement.prototype as { requestFullscreen?: unknown }).requestFullscreen = request;
    try {
      opened(100, 50);
      vi.useRealTimers();
      press("Full screen");
      await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
      expect(requests).toBe(1);
    } finally {
      delete (HTMLElement.prototype as { requestFullscreen?: unknown }).requestFullscreen;
      if (enabled) Object.defineProperty(document, "fullscreenEnabled", enabled);
      else delete (document as { fullscreenEnabled?: unknown }).fullscreenEnabled;
    }
  });

  it("drawsTheCentrePlayOverTheFileOnly", () => {
    opened(0, 0);
    expect(slot("site-video-player-cover")).not.toBeNull();
    source.emit("play");
    expect(slot("site-video-player-cover")).toBeNull();
    act(() => root?.unmount());
    root = undefined;
    source = new FakeSource();
    sources.next = source;
    draw({ source: { kind: "youtube", videoId: "abc" } });
    expect(slot("site-video-player-cover")).toBeNull();
  });
});
