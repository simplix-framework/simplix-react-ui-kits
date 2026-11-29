import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { bySlot, unmarked } from "../../testing/markup";
import { mediaProgressWidth, SiteContentBody, SiteMedia, SiteMediaFailed, SiteMediaProgress, SiteScrollFrame } from "../content";

describe("content", () => {
  it("frames a long body as a named region the keyboard reaches, in the size asked for", () => {
    const html = renderToStaticMarkup(
      <SiteScrollFrame label="Security pledge" size="sm">
        <p data-slot="test-words">words</p>
      </SiteScrollFrame>,
    );
    const frame = bySlot(html, "site-scroll-frame")[0];
    expect(frame?.attributes.role).toBe("region");
    expect(frame?.attributes["aria-label"]).toBe("Security pledge");
    expect(frame?.attributes.tabindex).toBe("0");
    expect(frame?.attributes["data-size"]).toBe("sm");
    expect(bySlot(renderToStaticMarkup(<SiteScrollFrame label="Terms">words</SiteScrollFrame>), "site-scroll-frame")[0]?.attributes["data-size"]).toBe("md");
  });

  it("draws what stands for a body while there is none", () => {
    for (const none of [null, undefined, ""]) {
      const html = renderToStaticMarkup(<SiteContentBody value={none} empty="No body" />);
      expect(bySlot(html, "site-content-body")).toHaveLength(1);
      expect(html).toContain(">No body<");
    }
  });

  it("frames a video the product serves and an embedded page", () => {
    const video = renderToStaticMarkup(<SiteMedia kind="video" src="/files/course.mp4" />);
    expect(bySlot(video, "site-media")).toHaveLength(1);
    expect(video).toContain("<video");
    expect(video).toContain('src="/files/course.mp4"');
    const frame = renderToStaticMarkup(<SiteMedia kind="frame" src="https://example.com/embed" title="Course" widescreen />);
    expect(frame).toContain("<iframe");
    expect(frame).toContain('title="Course"');
    expect(unmarked(frame)).toEqual([]);
  });

  it("draws the place of a video that cannot be played as a named picture", () => {
    const html = renderToStaticMarkup(<SiteMediaFailed label="The video cannot be played" mark={<svg data-slot="test-mark" />} />);
    const frame = bySlot(html, "site-media-failed")[0];
    expect(frame?.attributes.role).toBe("img");
    expect(frame?.attributes["aria-label"]).toBe("The video cannot be played");
    expect(bySlot(html, "test-mark")).toHaveLength(1);
  });

  it("draws how far a course was seen as a progress bar named by the words beside it", () => {
    const html = renderToStaticMarkup(<SiteMediaProgress percent={40} label="Progress 40%" />);
    const track = bySlot(html, "site-media-progress-track")[0];
    expect(track?.attributes.role).toBe("progressbar");
    expect(track?.attributes["aria-valuenow"]).toBe("40");
    expect(track?.attributes["aria-valuemin"]).toBe("0");
    expect(track?.attributes["aria-valuemax"]).toBe("100");
    expect(track?.attributes["aria-label"]).toBe("Progress 40%");
    expect(html).toContain("width:40%");
    expect(html).toContain(">Progress 40%<");
    expect(unmarked(html)).toEqual([]);
  });

  it("holds the seen share between none and all of the track", () => {
    expect(mediaProgressWidth(-5)).toBe("0%");
    expect(mediaProgressWidth(140)).toBe("100%");
    expect(mediaProgressWidth(Number.NaN)).toBe("0%");
    expect(mediaProgressWidth(62)).toBe("62%");
  });
});
