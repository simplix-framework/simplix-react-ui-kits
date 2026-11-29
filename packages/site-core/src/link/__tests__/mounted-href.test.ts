import { describe, expect, it } from "vitest";

import { mountedHref } from "../mounted-href";

describe("mountedHref", () => {
  it("leads a path of the site by the mount, with or without the mount's closing slash", () => {
    expect(mountedHref("/", "/portal/visitor/")).toBe("/portal/visitor/");
    expect(mountedHref("/visits?tab=past", "/portal/visitor")).toBe("/portal/visitor/visits?tab=past");
    expect(mountedHref("/help#contact", "/portal/visitor/")).toBe("/portal/visitor/help#contact");
  });

  it("leaves a path as it is for a site served from the origin", () => {
    expect(mountedHref("/pricing", "/")).toBe("/pricing");
    expect(mountedHref("/", "")).toBe("/");
  });

  it("leaves another origin's address, a relative address and a fragment to the browser", () => {
    expect(mountedHref("https://files.example.test/app.dmg", "/portal/visitor/")).toBe("https://files.example.test/app.dmg");
    expect(mountedHref("//cdn.example.test/logo.svg", "/portal/visitor/")).toBe("//cdn.example.test/logo.svg");
    expect(mountedHref("mailto:desk@example.test", "/portal/visitor/")).toBe("mailto:desk@example.test");
    expect(mountedHref("#terms", "/portal/visitor/")).toBe("#terms");
    expect(mountedHref("next", "/portal/visitor/")).toBe("next");
  });
});
