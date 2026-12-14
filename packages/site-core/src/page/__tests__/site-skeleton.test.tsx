import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { bySlot, unmarked } from "../../testing/markup";
import { SiteSkeleton, SiteSkeletonGroup } from "../site-bits";
import { siteSkeletonStyle } from "../site-page.style";

describe("SiteSkeleton", () => {
  it("is a line by default, hidden from a screen reader, and takes the whole row", () => {
    const shape = bySlot(renderToStaticMarkup(<SiteSkeleton />), "site-skeleton")[0];
    expect(shape?.attributes["data-shape"]).toBe("line");
    expect(shape?.attributes["aria-hidden"]).toBe("true");
    expect(shape?.attributes["data-width"]).toBeUndefined();
  });

  it("draws each shape and shortens a line to the width it is given", () => {
    for (const shape of ["line", "title", "block", "round"] as const) {
      expect(bySlot(renderToStaticMarkup(<SiteSkeleton shape={shape} />), "site-skeleton")[0]?.attributes["data-shape"]).toBe(shape);
    }
    expect(bySlot(renderToStaticMarkup(<SiteSkeleton width="half" />), "site-skeleton")[0]?.attributes["data-width"]).toBe("half");
  });

  it("keeps a round mark at its own size whatever width is asked", () => {
    expect(bySlot(renderToStaticMarkup(<SiteSkeleton shape="round" width="full" />), "site-skeleton")[0]?.attributes["data-width"]).toBeUndefined();
  });

  it("stops pulsing for a reader who asked for less motion", () => {
    expect(siteSkeletonStyle.base).toContain("animate-pulse");
    expect(siteSkeletonStyle.base).toContain("motion-reduce:animate-none");
  });
});

describe("SiteSkeletonGroup", () => {
  it("is one busy status that a screen reader reads by its label", () => {
    const html = renderToStaticMarkup(
      <SiteSkeletonGroup label="Loading your visits">
        <SiteSkeleton shape="title" width="half" />
        <SiteSkeleton />
      </SiteSkeletonGroup>,
    );
    const group = bySlot(html, "site-skeleton-group")[0];
    expect(group?.attributes.role).toBe("status");
    expect(group?.attributes["aria-busy"]).toBe("true");
    expect(bySlot(html, "site-live")).toHaveLength(1);
    expect(html).toContain("Loading your visits");
    expect(bySlot(html, "site-skeleton")).toHaveLength(2);
    expect(unmarked(html)).toEqual([]);
  });
});
