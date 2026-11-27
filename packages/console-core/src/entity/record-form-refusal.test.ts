import { describe, expect, it } from "vitest";

import { ClientRefusal, isClientRefusal, refusalOf } from "./record-form";

const validation = {
  data: {
    errorCode: "VAL_VALIDATION_FAILED",
    message: "Validation failed",
    errorDetail: [{ field: "roleCode", message: "Must start with a letter", label: "Role Code" }],
  },
};

describe("refusalOf", () => {
  it("puts a field error on the field it names and leaves the banner without a sentence", () => {
    const refusal = refusalOf(validation, ["roleCode", "roleNameI18n"]);
    expect(refusal.fields).toEqual({ roleCode: "Must start with a letter" });
    expect(refusal.labels).toEqual({ roleCode: "Role Code" });
    expect(refusal.message).toBeUndefined();
  });

  it("matches a plain field to the localized field it belongs to", () => {
    const error = { data: { errorDetail: [{ field: "roleName", message: "Too long" }] } };
    expect(refusalOf(error, ["roleNameI18n"]).fields).toEqual({ roleNameI18n: "Too long" });
  });

  it("matches one language of a localized field to that field", () => {
    const error = { data: { errorDetail: [{ field: "roleNameI18n.en", message: "Already used" }] } };
    const refusal = refusalOf(error, ["roleCode", "roleNameI18n"]);
    expect(refusal.fields).toEqual({ roleNameI18n: "Already used" });
    expect(refusal.message).toBeUndefined();
  });

  it("keeps the key of a part whose field the form does not draw", () => {
    const error = { data: { errorDetail: [{ field: "address.city", message: "Required" }] } };
    expect(refusalOf(error, ["roleCode"]).fields).toEqual({ "address.city": "Required" });
  });

  it("keeps the server's sentence when no drawn field is named", () => {
    const refusal = refusalOf(new Error("The operation could not be completed"), ["roleCode"]);
    expect(refusal.message).toBe("The operation could not be completed");
    expect(refusal.fields).toEqual({});
  });

  it("says the server refused what the server answered", () => {
    expect(refusalOf(validation, ["roleCode"]).source).toBe("server");
    expect(refusalOf(new Error("The operation could not be completed"), ["roleCode"]).source).toBe("server");
  });

  it("says the page's own check refused what it raised before any request", () => {
    const refusal = refusalOf(new ClientRefusal([{ field: "roleCode", message: "Required" }]), ["roleCode"]);
    expect(refusal.source).toBe("client");
    expect(refusal.fields).toEqual({ roleCode: "Required" });
  });

  it("reads the marker and not the class, so a second copy of the package is read the same", () => {
    expect(isClientRefusal(Object.assign(new Error("x"), { clientCheck: true, errors: [] }))).toBe(true);
    expect(isClientRefusal(new Error("x"))).toBe(false);
    expect(isClientRefusal(undefined)).toBe(false);
  });
});

describe("a refusal the server names after a field the form does not draw", () => {
  const refused = (errors: readonly { field: string; message: string; label?: string }[]) => Object.assign(new Error("Validation failed"), { errors });
  const labels = { name: "Name", businessRegistrationNumber: "Registration number" };
  const keys = Object.keys(labels);

  it("goes to the one drawn field the server's label names", () => {
    const refusal = refusalOf(refused([{ field: "businessRegistrationNumberNormalized", message: "Already in use", label: "Registration number" }]), keys, labels);
    expect(refusal.fields).toEqual({ businessRegistrationNumber: "Already in use" });
    expect(refusal.message).toBeUndefined();
    expect(refusal.paths).toEqual({ businessRegistrationNumberNormalized: "Already in use" });
  });

  it("keeps its own key when no drawn field or two of them carry that label", () => {
    const error = refused([{ field: "ownerNormalized", message: "Already in use", label: "Owner" }]);
    expect(refusalOf(error, keys, labels).fields).toEqual({ ownerNormalized: "Already in use" });
    expect(refusalOf(error, ["a", "b"], { a: "Owner", b: "Owner" }).fields).toEqual({ ownerNormalized: "Already in use" });
    expect(refusalOf(refused([{ field: "ownerNormalized", message: "Already in use" }]), keys, labels).fields).toEqual({ ownerNormalized: "Already in use" });
  });

  it("leaves a field the form draws under its own key whatever label the server gives it", () => {
    const refusal = refusalOf(refused([{ field: "name", message: "Required", label: "Registration number" }]), keys, labels);
    expect(refusal.fields).toEqual({ name: "Required" });
  });
});
