import { describe, expect, it } from "vitest";

import { siteErrorKind, siteErrorView, type SiteErrorEvent, type SiteErrorsCopy } from "../errors";
import { siteErrorReasonStyle } from "../errors.style";

const copy: SiteErrorsCopy = {
  titles: { validation: "Check what you entered", auth: "Not allowed", client: "Not sent", server: "Something went wrong", network: "No connection", unknown: "Something went wrong", gateway: "Service unavailable" },
  unavailable: "The service is not answering. Try again in a moment.",
  fallback: "The request could not be finished.",
  close: "Close",
  closeAll: (count) => `Close all (${count})`,
};

const event = (over: Partial<SiteErrorEvent>): SiteErrorEvent => ({ category: "server", message: "", raw: undefined, ...over });

describe("siteErrorView", () => {
  it("says nothing while no failure waits", () => {
    expect(siteErrorView([], copy)).toBeUndefined();
  });

  it("titles the first failure by its kind and leads with the server's own sentence", () => {
    expect(siteErrorView([event({ category: "client", status: 409, message: "The plan is already yours" })], copy)).toEqual({
      title: "Not sent",
      description: "The plan is already yours",
      fields: [],
    });
  });

  it("names each field's reason a rejected request carries", () => {
    const view = siteErrorView([event({ category: "validation", message: "Check the form", validationErrors: [{ field: "email", message: "Enter an email address" }] })], copy);
    expect(view?.fields).toEqual(["Enter an email address"]);
  });

  it("leads a field's reason with what the server calls the field, and never with its key", () => {
    const view = siteErrorView(
      [
        event({
          category: "validation",
          message: "Check the form",
          validationErrors: [
            { field: "companyName", label: "Company", message: "Enter a name" },
            { field: "email", label: "email", message: "Enter an email address" },
          ],
        }),
      ],
      copy,
    );
    expect(view?.fields).toEqual(["Company: Enter a name", "Enter an email address"]);
  });

  it("says a rule once where the server states it both as its sentence and as the field's reason", () => {
    const refused = event({
      category: "validation",
      message: "Check the date of birth",
      validationErrors: [
        { field: "birthDate", label: "Date of birth", message: "Check the date of birth" },
        { field: "email", message: "Enter an email address" },
      ],
    });
    expect(siteErrorView([refused], copy)).toMatchObject({ description: "Check the date of birth", fields: ["Enter an email address"] });
  });

  it("words a failure without a sentence by the failure itself where the product does", () => {
    const worded: SiteErrorsCopy = { ...copy, fallback: (failure) => (failure.errorCode === "GEN_CONFLICT" ? "This clashes with what is stored." : "The request could not be finished.") };
    expect(siteErrorView([event({ errorCode: "GEN_CONFLICT" })], worded)?.description).toBe("This clashes with what is stored.");
    expect(siteErrorView([event({ errorCode: "GEN_CONFLICT", message: "The slot is taken" })], worded)?.description).toBe("The slot is taken");
    expect(siteErrorView([event({})], worded)?.description).toBe("The request could not be finished.");
  });

  it("tells a server that is not answering calmly, never with the bare status it sent", () => {
    const view = siteErrorView([event({ status: 503, message: "HTTP 503", validationErrors: [{ field: "x", message: "y" }] })], copy);
    expect(view).toEqual({ title: "Service unavailable", description: copy.unavailable, fields: [] });
    expect(siteErrorKind(event({ status: 500 }))).toBe("server");
  });

  it("tells a server that broke, and one not reached, by the product's sentence and not by the generic one that came", () => {
    const broken = Object.assign(new Error("Internal server error"), { status: 500, data: { type: "ERROR", message: "Internal server error" } });
    expect(siteErrorView([event({ status: 500, message: "Internal server error", raw: broken })], copy)?.description).toBe(copy.fallback);
    expect(siteErrorView([event({ category: "network", message: "Failed to fetch" })], copy)?.description).toBe(copy.fallback);
  });

  it("falls back to the product's sentence for a failure without one, and offers to close them all when more wait", () => {
    const view = siteErrorView([event({}), event({ message: "Second" })], copy);
    expect(view?.description).toBe(copy.fallback);
    expect(view?.closeAll).toBe("Close all (2)");
  });

  it("draws each field reason as a list item", () => {
    expect(siteErrorReasonStyle.base).toContain("list-disc");
  });
});
