import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SiteCheckbox } from "../choices";

describe("SiteCheckbox field", () => {
  it("posts its field while checked, as a native box posts rememberMe=on", () => {
    const html = renderToStaticMarkup(<SiteCheckbox checked onCheckedChange={() => {}} label="Remember me" field={{ name: "rememberMe", value: "on" }} />);
    expect(html).toMatch(/<input type="hidden" name="rememberMe" value="on"\/?>/);
  });

  it("posts nothing while unchecked, and nothing without a field", () => {
    expect(renderToStaticMarkup(<SiteCheckbox checked={false} onCheckedChange={() => {}} label="Remember me" field={{ name: "rememberMe", value: "on" }} />)).not.toContain("rememberMe");
    expect(renderToStaticMarkup(<SiteCheckbox checked onCheckedChange={() => {}} label="Remember me" />)).not.toContain('type="hidden"');
  });

  it("posts its field from a box with no words beside it too", () => {
    expect(renderToStaticMarkup(<SiteCheckbox checked onCheckedChange={() => {}} name="Terms" field={{ name: "termsAccepted", value: "on" }} />)).toContain('name="termsAccepted"');
  });

  it("draws the note under the words as the box's description, outside its name", () => {
    const html = renderToStaticMarkup(<SiteCheckbox checked={false} onCheckedChange={() => {}} label="I agree" note="The time you agree is recorded" describedBy="why" />);
    const note = html.match(/<span[^>]*data-slot="site-checkbox-note"[^>]*id="([^"]+)"[^>]*>The time you agree is recorded<\/span>/) ?? html.match(/<span[^>]*id="([^"]+)"[^>]*data-slot="site-checkbox-note"[^>]*>The time you agree is recorded<\/span>/);
    expect(note).not.toBeNull();
    expect(html).toContain(`aria-describedby="why ${note?.[1]}"`);
    // The note stands after the label, so the label's words alone name the box.
    expect(html.indexOf("</label>")).toBeLessThan(html.indexOf("The time you agree is recorded"));
    // Without words beside the box there is no line to draw the note under.
    expect(renderToStaticMarkup(<SiteCheckbox checked={false} onCheckedChange={() => {}} name="Terms" note="Recorded" />)).not.toContain("site-checkbox-note");
  });
});
