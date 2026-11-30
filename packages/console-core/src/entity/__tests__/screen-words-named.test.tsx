import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import en from "../locales/features/en.json";

vi.mock("@simplix-react/i18n/react", () => ({
  useTranslation: (namespace: string) => ({
    t: (key: string, values: Record<string, string> = {}) => {
      const words = namespace.startsWith("entity/") ? { _label: "Agreement document", _plural: "Pledge documents" } : en;
      const template = key.split(".").reduce<unknown>((at, part) => (at as Record<string, unknown> | undefined)?.[part], words);
      return typeof template === "string" ? template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => values[name] ?? "") : key;
    },
  }),
}));

const { useScreenWords } = await import("../screen-words");

function wordsOf(names?: { readonly label?: string }) {
  let seen: ReturnType<typeof useScreenWords> | undefined;
  function Probe() {
    seen = useScreenWords("agreementDocument", names);
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  if (!seen) throw new Error("the probe did not render");
  return seen;
}

describe("a screen that names its records itself", () => {
  it("sets the given name in every verb and message, in place of the entity's", () => {
    const named = wordsOf({ label: "Pledge document" });
    const plain = wordsOf();
    expect(named.label).toBe("Pledge document");
    for (const key of ["add", "editTitle", "deleteTitle", "created", "saved", "deleted"] as const) {
      expect(named[key]).toBe(plain[key].replace("Agreement document", "Pledge document").replace("agreement document", "pledge document"));
      expect(named[key]).not.toBe(plain[key]);
    }
  });

  it("keeps the plural the catalog gives the list", () => {
    expect(wordsOf({ label: "Pledge document" }).plural).toBe("Pledge documents");
  });
});
