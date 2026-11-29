import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { bySlot, silentRefusals, unmarked } from "../../testing/markup";
import { SiteActionTile, SiteActionTiles } from "../action-tile";

describe("SiteActionTile", () => {
  it("draws a tile as one button named by its title and what it is for", () => {
    const html = renderToStaticMarkup(
      <SiteActionTiles>
        <SiteActionTile id="delivery" title="Delivery" body="Goods brought to the dock" icon={<svg data-slot="test-icon" />} trail={<svg data-slot="test-trail" />} onSelect={() => {}} />
      </SiteActionTiles>,
    );
    const tile = bySlot(html, "site-action-tile")[0];
    expect(tile?.name).toBe("button");
    expect(tile?.attributes.type).toBe("button");
    expect(tile?.attributes["data-action"]).toBe("delivery");
    expect(tile?.attributes["aria-pressed"]).toBeUndefined();
    expect(html).toContain(">Delivery<");
    expect(html).toContain(">Goods brought to the dock<");
    // The glyphs are for the eye: the button's name is its words alone.
    expect(bySlot(html, "site-action-tile-icon")[0]?.attributes["aria-hidden"]).toBe("true");
    expect(bySlot(html, "site-action-tile-trail")[0]?.attributes["aria-hidden"]).toBe("true");
    expect(unmarked(html)).toEqual([]);
  });

  it("says which choice was made on an earlier pass", () => {
    const html = renderToStaticMarkup(
      <SiteActionTiles>
        <SiteActionTile id="a" title="A" pressed onSelect={() => {}} />
        <SiteActionTile id="b" title="B" pressed={false} onSelect={() => {}} />
      </SiteActionTiles>,
    );
    const [a, b] = bySlot(html, "site-action-tile");
    expect(a?.attributes["aria-pressed"]).toBe("true");
    expect(a?.attributes["data-pressed"]).toBe("true");
    expect(b?.attributes["aria-pressed"]).toBe("false");
    expect(b?.attributes["data-pressed"]).toBe("false");
  });

  it("describes a tile that waits by why it waits", () => {
    const hidden = renderToStaticMarkup(<SiteActionTile id="a" title="A" disabled reason="Sending the request" onSelect={() => {}} />);
    const tile = bySlot(hidden, "site-action-tile")[0];
    expect(tile?.attributes.disabled).toBeDefined();
    const reason = bySlot(hidden, "site-action-reason")[0];
    expect(tile?.attributes["aria-describedby"]).toBe(reason?.attributes.id);
    expect(hidden).toContain(">Sending the request<");
    expect(silentRefusals(hidden)).toEqual([]);
    // Where the page draws the line, the tile is described by it and draws none of its own.
    const lined = renderToStaticMarkup(<SiteActionTile id="a" title="A" disabled reason="Sending" describedBy="why" onSelect={() => {}} />);
    expect(bySlot(lined, "site-action-tile")[0]?.attributes["aria-describedby"]).toBe("why");
    expect(bySlot(lined, "site-action-reason")).toHaveLength(0);
  });
});
