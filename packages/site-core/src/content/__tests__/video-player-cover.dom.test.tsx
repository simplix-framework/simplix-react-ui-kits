import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { SiteVideoPlayer, type SiteVideoPlayerProps } from "../video-player";

/**
 * The play cover of a paused file over the real file source: whenever the cover is drawn it stands
 * after the video in the stage, which is what paints it over the video, and a press on it plays.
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
};

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

beforeEach(() => {
  // jsdom plays nothing: the element reports the state a browser would.
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function play(this: HTMLMediaElement) {
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function pause(this: HTMLMediaElement) {
    this.dispatchEvent(new Event("pause"));
  });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.restoreAllMocks();
});

function draw(source: SiteVideoPlayerProps["source"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(SiteVideoPlayer, { source, restricted: true, labels })));
}

const stage = () => host?.querySelector<HTMLElement>('[data-slot="site-video-player-stage"]') as HTMLElement;
const cover = () => host?.querySelector<HTMLButtonElement>('[data-slot="site-video-player-cover"]') ?? null;
const video = () => host?.querySelector("video") as HTMLVideoElement;
/** The stage's children in the order they are painted: a later one covers an earlier one. */
const painted = () => Array.from(stage().children).map((child) => child.getAttribute("data-slot") ?? child.tagName.toLowerCase());

describe("the play cover of a file", () => {
  it("stands over the video when the player opens", () => {
    draw({ kind: "file", src: "/videos/course.mp4" });
    expect(painted()).toEqual(["video", "site-video-player-cover"]);
  });

  it("starts the video when it is pressed, and leaves while the video plays", () => {
    draw({ kind: "file", src: "/videos/course.mp4" });
    act(() => cover()?.click());
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    expect(painted()).toEqual(["video"]);
  });

  it("stands over the video again once the video is paused", () => {
    draw({ kind: "file", src: "/videos/course.mp4" });
    act(() => cover()?.click());
    act(() => video().pause());
    expect(painted()).toEqual(["video", "site-video-player-cover"]);
  });

  it("stands over the video of a source opened in the place of another", () => {
    draw({ kind: "file", src: "/videos/course.mp4" });
    act(() => root?.render(createElement(SiteVideoPlayer, { source: { kind: "file", src: "/videos/other.mp4" }, restricted: true, labels })));
    expect(video().getAttribute("src")).toBe("/videos/other.mp4");
    expect(painted()).toEqual(["video", "site-video-player-cover"]);
  });
});
