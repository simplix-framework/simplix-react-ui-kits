import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { countBadgeText, CountedIconButton } from "../counted-icon-button";

describe("the badge of a count", () => {
  it.each([
    [3, false, "3"],
    [0, false, undefined],
    [3, true, "3+"],
    [0, true, "?"],
  ])("writes %s (partial: %s) as %s", (count, partial, text) => {
    expect(countBadgeText(count, partial)).toBe(text);
  });

  it("stands on the button for a part that was not read, and is not drawn for a known zero", () => {
    const draw = (partial: boolean) => renderToStaticMarkup(<CountedIconButton count={0} partial={partial} label="Notifications" onClick={() => {}}>bell</CountedIconButton>);
    expect(draw(true)).toContain(">?<");
    expect(draw(false)).not.toContain('data-slot="badge"');
  });
});
