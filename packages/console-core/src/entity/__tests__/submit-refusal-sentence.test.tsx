import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useFailureSentence } from "../submit-refusal";

vi.mock("@simplix-react/i18n/react", () => ({ useTranslation: (namespace: string) => ({ t: (key: string) => `${namespace}:${key}` }) }));

/** What a screen that catches a failure itself is told of it. */
function Told({ error }: { readonly error: unknown }) {
  const sentence = useFailureSentence();
  return <p>{sentence(error) ?? "the screen\u2019s own words"}</p>;
}

describe("the failure a screen tells in a place of its own", () => {
  it("is told in the kit\u2019s words where a command met no answer", () => {
    const lost = Object.assign(new TypeError("Failed to fetch"), { path: "/roles/1", method: "PATCH", timedOut: true });
    expect(renderToStaticMarkup(<Told error={lost} />)).toMatch(/^<p>[^<]*\/features:failure\.unansweredChange<\/p>$/);
  });

  it("is the server\u2019s reason of a refusal, and the screen\u2019s own words where nothing states one", () => {
    expect(renderToStaticMarkup(<Told error={{ status: 409, message: "Taken" }} />)).toBe("<p>Taken</p>");
    expect(renderToStaticMarkup(<Told error={undefined} />)).toBe("<p>the screen\u2019s own words</p>");
  });
});
