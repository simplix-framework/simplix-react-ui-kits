import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { useDetailWidthLimits } from "../detail-width";

let drawn: (number | undefined)[] = [];
function Probe({ presentation }: { readonly presentation: string }) {
  drawn.push(useDetailWidthLimits(presentation).width);
  return null;
}

/** The design's stylesheet as the window's width leaves it: one value per window. */
const sheet = document.head.appendChild(document.createElement("style"));
const design = (panel: string) => {
  sheet.textContent = `:root { --detail-panel-width: ${panel}; --detail-drawer-width: 720px; }`;
};
const resized = () => act(() => void window.dispatchEvent(new Event("resize")));

let root: Root;
const draw = (presentation: string) => act(() => root.render(<Probe presentation={presentation} />));

beforeAll(() => void vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true));
beforeEach(() => {
  root = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(() => {
  act(() => root.unmount());
  drawn = [];
});

describe("useDetailWidthLimits in a window that changes", () => {
  it("reads the width the design names for the window as it is now, and draws nothing for a step that names the same", () => {
    design("668px");
    draw("panel");
    expect(drawn.at(-1)).toBe(668);

    const before = drawn.length;
    resized();
    expect(drawn).toHaveLength(before);

    design("520px");
    resized();
    expect(drawn.at(-1)).toBe(520);

    design("668px");
    resized();
    expect(drawn.at(-1)).toBe(668);
  });

  it("follows the presentation it is asked for", () => {
    design("668px");
    draw("panel");
    draw("drawer");
    expect(drawn.at(-1)).toBe(720);
    resized();
    expect(drawn.at(-1)).toBe(720);
  });
});
