import { RouterContext } from "@simplix-react/ui";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { isAppRoute, isOtherOrigin, RecordValueView } from "../record-value";

describe("a RecordValue marked as code", () => {
  it("draws its text in the monospaced face, inside a code element", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { text: "baseline.jobPositions", code: true } }));
    expect(html).toMatch(/<code[^>]*>baseline\.jobPositions<\/code>/);
  });

  it("leaves plain text as plain text", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { text: "Head office" } }));
    expect(html).not.toContain("<code");
    expect(html).toMatch(/<span class="[^"]*">Head office<\/span>/);
  });
});

describe("a RecordValue's text in a cell that keeps one line", () => {
  // The text is a flex item, so the cell's own `text-overflow` never reaches it: without a clip and
  // an ellipsis of its own a long address is cut mid-word with no mark.
  const fits = (html: string, text: string) => new RegExp(`class="[^"]*\\bmin-w-0\\b[^"]*\\boverflow-clip\\b[^"]*\\btext-ellipsis\\b[^"]*"[^>]*>${text}<`).test(html);

  it("takes the width its row leaves it and ends in an ellipsis", () => {
    expect(fits(renderToStaticMarkup(createElement(RecordValueView, { value: { text: "alex.kim@example.com" } })), "alex.kim@example.com")).toBe(true);
    expect(fits(renderToStaticMarkup(createElement(RecordValueView, { value: { text: "baseline.key", code: true } })), "baseline.key")).toBe(true);
    expect(fits(renderToStaticMarkup(createElement(RecordValueView, { value: { text: "Alex", sub: "Head of finance" } })), "Head of finance")).toBe(true);
  });

  it("leaves a plain string, which the cell around it already ellipsizes, as it is", () => {
    expect(renderToStaticMarkup(createElement(RecordValueView, { value: "alex.kim@example.com" }))).toBe("alex.kim@example.com");
  });
});

describe("a RecordValue drawn as a link", () => {
  it("draws its name in the link button, which takes the primary text shade itself", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "Credits E2E", onClick: () => {} } }));
    expect(html).toMatch(/data-variant="link"[^>]*>Credits E2E<\/button>/);
  });

  it("leaves a link with nowhere to go as plain text", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "Credits E2E" } }));
    expect(html).not.toContain("<button");
  });

  it("opens an address on another origin in a new tab and one on its own in place", () => {
    const away = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "1.2", href: "https://portal.example/terms?version=1.2" } }));
    expect(away).toMatch(/<a[^>]*href="https:\/\/portal\.example\/terms\?version=1\.2"[^>]*target="_blank"[^>]*rel="noreferrer"[^>]*>1\.2<\/a>/);
    const here = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "1.2", href: "/terms?version=1.2" } }));
    expect(here).not.toContain("target=");
  });
});

describe("a RecordValue link marked as code", () => {
  it("draws the name of a link in the monospaced face inside the link", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "txn_01hx", code: true, href: "/payment-events/9" } }));
    expect(html).toMatch(/<a href="\/payment-events\/9"[^>]*><code[^>]*>txn_01hx<\/code><\/a>/);
  });

  it("draws a pressable name that is no address in the monospaced face too", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "txn_01hx", code: true, onClick: () => {} } }));
    expect(html).toMatch(/data-variant="link"[^>]*><code[^>]*>txn_01hx<\/code><\/button>/);
  });

  it("draws a link with nowhere to go as code text, and keeps the face beside a badge or a second line", () => {
    expect(renderToStaticMarkup(createElement(RecordValueView, { value: { link: "txn_01hx", code: true } }))).toMatch(/<code[^>]*>txn_01hx<\/code>/);
    const lined = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "txn_01hx", code: true, href: "/x", sub: "Paddle" } }));
    expect(lined).toMatch(/<code[^>]*>txn_01hx<\/code>/);
    expect(lined).toContain("Paddle");
  });

  it("leaves a link without the mark as the plain name", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { link: "Credits E2E", href: "/x" } }));
    expect(html).not.toContain("<code");
  });
});

describe("a link of a RecordValue under a mounted router", () => {
  const mounted = { navigate: () => undefined, getSearchParams: () => new URLSearchParams(), setSearchParams: () => undefined, useCurrentPath: () => "/", buildHref: (to: string) => `/console${to}` };
  const drawn = (href: string, router: typeof mounted | Omit<typeof mounted, "buildHref"> | null) =>
    renderToStaticMarkup(createElement(RouterContext.Provider, { value: router }, createElement(RecordValueView, { value: { link: "Mira Han", href } })));

  it("writes a route of the app under the path the app is mounted at", () => {
    expect(drawn("/users?id=u-1", mounted)).toContain('href="/console/users?id=u-1"');
  });

  it("leaves an address on another origin and a protocol-relative one as written", () => {
    expect(drawn("https://portal.example/terms", mounted)).toContain('href="https://portal.example/terms"');
    expect(drawn("//portal.example/terms", mounted)).toContain('href="//portal.example/terms"');
  });

  it("writes the route as it is where no adapter says where the app is mounted", () => {
    const { buildHref: _buildHref, ...plain } = mounted;
    expect(drawn("/users?id=u-1", plain)).toContain('href="/users?id=u-1"');
    expect(drawn("/users?id=u-1", null)).toContain('href="/users?id=u-1"');
  });
});

describe("isAppRoute", () => {
  it("reads a root-relative address as a route, and an absolute, protocol-relative or fragment one as none", () => {
    expect(isAppRoute("/users?id=1")).toBe(true);
    expect(isAppRoute("//portal.example/users")).toBe(false);
    expect(isAppRoute("https://portal.example/users")).toBe(false);
    expect(isAppRoute("#notes")).toBe(false);
  });
});

describe("isOtherOrigin", () => {
  it("reads an absolute address on another origin as elsewhere, and a relative or same-origin one as here", () => {
    expect(isOtherOrigin("https://portal.example/terms", "https://console.example")).toBe(true);
    expect(isOtherOrigin("https://console.example/users", "https://console.example")).toBe(false);
    expect(isOtherOrigin("/terms?version=1.2", "https://console.example")).toBe(false);
    expect(isOtherOrigin("https://", "https://console.example")).toBe(false);
  });
});

describe("a RecordValue marked as a block", () => {
  it("keeps the line breaks of a several-line machine value", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { text: '{\n  "a": 1\n}', code: true, block: true } }));
    expect(html).toContain("whitespace-pre-wrap");
    expect(html).toContain('{\n  &quot;a&quot;: 1\n}');
  });

  it("fills the width of the row it stands in rather than stopping at its longest line", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { text: "{}", code: true, block: true } }));
    expect(html).toMatch(/class="[^"]*\bw-full\b/);
  });
});

describe("a RecordValue text with a leading icon", () => {
  it("draws the icon before the text, hidden from assistive technology", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { text: "Main building", icon: createElement("svg", { "data-testid": "glyph" }) } }));
    expect(html).toMatch(/<span aria-hidden="true"[^>]*data-slot="console-record-value-icon"[^>]*><svg data-testid="glyph"><\/svg><\/span><span[^>]*>Main building<\/span>/);
  });

  it("draws no icon slot for a text that passes none", () => {
    expect(renderToStaticMarkup(createElement(RecordValueView, { value: { text: "Main building" } }))).not.toContain("console-record-value-icon");
  });
});

describe("a RecordValue badge in a categorical hue", () => {
  const draw = (value: Parameters<typeof RecordValueView>[0]["value"]) => renderToStaticMarkup(createElement(RecordValueView, { value }));

  it("draws the badge inside the hue slot, neutral underneath so the hue wins over its tone", () => {
    const html = draw({ badge: { label: "Building", tone: "info", hue: "blue" } });
    expect(html).toMatch(/^<span[^>]*data-part="console-record-badges"[^>]*><span[^>]*data-slot="console-record-badge-hue"[^>]*data-hue="blue"[^>]*><span[^>]*data-slot="status-badge"[^>]*data-tone="neutral"[^>]*><span>Building<\/span><\/span><\/span><\/span>$/);
  });

  it("draws each badge of a row in its own hue", () => {
    const html = draw({ badges: [{ label: "Floor", hue: "violet" }, { label: "Open", tone: "success" }] });
    expect(html).toMatch(/data-slot="console-record-badge-hue"[^>]*data-hue="violet"[^>]*><span[^>]*data-tone="neutral"[^>]*><span>Floor</);
    expect(html).toMatch(/data-slot="status-badge"[^>]*data-tone="success"[^>]*><span>Open</);
    expect(html.match(/data-slot="console-record-badge-hue"/g)).toHaveLength(1);
  });

  it("draws the hue on a badge beside a text", () => {
    expect(draw({ text: "Main", badge: { label: "Zone", hue: "green" } })).toMatch(/data-slot="console-record-badge-hue"[^>]*data-hue="green"[^>]*><span[^>]*data-tone="neutral"[^>]*><span>Zone</);
  });

  it("leaves a badge without a hue as it was", () => {
    expect(draw({ badge: { label: "Active", tone: "success" } })).toMatch(/^<span class="whitespace-nowrap" data-part="console-record-badges"[^>]*><span[^>]*data-slot="status-badge"[^>]*data-tone="success"[^>]*><span>Active<\/span><\/span><\/span>$/);
  });
});

describe("a RecordValue text with its icon in a hue", () => {
  it("draws the icon as a tile in the hue, hidden from assistive technology, in place of the muted glyph", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { text: "Main building", icon: createElement("svg", { "data-testid": "glyph" }), iconHue: "blue" } }));
    expect(html).toMatch(/<span aria-hidden="true"[^>]*data-slot="console-record-icon-tile"[^>]*data-hue="blue"[^>]*><svg data-testid="glyph"><\/svg><\/span><span[^>]*>Main building<\/span>/);
    expect(html).not.toContain("console-record-value-icon");
  });

  it("draws no tile for an icon without a hue", () => {
    const html = renderToStaticMarkup(createElement(RecordValueView, { value: { text: "Main building", icon: createElement("svg") } }));
    expect(html).toContain("console-record-value-icon");
    expect(html).not.toContain("console-record-icon-tile");
  });
});

// A badge longer than its field ran out of the record on a phone, the Japanese action of a business log among them (F-S-532).
describe("a RecordValue badge that is the whole of its value", () => {
  const draw = (value: Parameters<typeof RecordValueView>[0]["value"]) => renderToStaticMarkup(createElement(RecordValueView, { value }));
  const WRAPS = 'data-part="console-record-badges"';

  it("takes the part that lets it go on over more lines in a record's field, in a tone, in a hue and among several", () => {
    expect(draw({ badge: { label: "Written in by staff" } })).toContain(WRAPS);
    expect(draw({ badge: { label: "Written in by staff", hue: "blue" } })).toContain(WRAPS);
    expect(draw({ badges: [{ label: "Written in by staff" }, { label: "Open" }] })).toContain(WRAPS);
  });

  it("keeps its words on one line beside a text, which gives way first", () => {
    expect(draw({ text: "Main", badge: { label: "Out of use" } })).not.toContain(WRAPS);
  });
});
