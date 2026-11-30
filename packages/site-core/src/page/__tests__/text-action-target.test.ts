import { describe, expect, it } from "vitest";

import { siteTextActionStyle } from "../site-page.style";

describe("the press target of a text action", () => {
  it("is widened under the words to the smallest target a finger hits, and draws nothing", () => {
    const base = String((siteTextActionStyle as { base?: unknown }).base ?? JSON.stringify(siteTextActionStyle));
    for (const part of ["relative", "after:absolute", "after:min-h-6", "after:min-w-6", "after:content-['']"]) expect(base).toContain(part);
  });
});
