import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import features from "../locales/features/en.json";
import { useRecordContract, type ContractField, type ContractOverrides } from "../record-contract";

type Contract = ReturnType<typeof useRecordContract>;

async function probe<T>(read: (contract: Contract) => T, overrides?: ContractOverrides): Promise<T> {
  const adapter = new I18nextAdapter({
    defaultLocale: "en",
    fallbackLocale: "en",
    locales: [{ code: "en", name: "English", englishName: "English" }],
    resources: { en: { "console-entity-ui/features": features as Record<string, unknown>, "entity/company": { fields: { status: "Status" } } } },
  });
  await adapter.initialize();
  function Probe() {
    const contract = useRecordContract("company", overrides);
    return createElement("pre", null, JSON.stringify(read(contract)));
  }
  const html = renderToStaticMarkup(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(Probe) }) }));
  const json = /<pre>([\s\S]*)<\/pre>/.exec(html)?.[1] ?? "null";
  return JSON.parse(json.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'")) as T;
}

const status: ContractField = { name: "status", kind: "enum", options: ["ACTIVE", "SUSPENDED", "RETIRED"], tones: { ACTIVE: "success", SUSPENDED: "warning" } };

/** An enum column carries the tones its badges take, so a chip row over the same field can draw them. */
describe("an enum column of the record contract", () => {
  it("carries the tones SimpliX Meta declares on its values", async () => {
    expect(await probe((contract) => contract.column(status).tones)).toEqual({ ACTIVE: "success", SUSPENDED: "warning" });
  });

  it("carries the screen's tones over the declared ones", async () => {
    expect(await probe((contract) => contract.column(status).tones, { tones: { status: { SUSPENDED: "danger", RETIRED: "neutral" } } })).toEqual({
      ACTIVE: "success",
      SUSPENDED: "danger",
      RETIRED: "neutral",
    });
  });

  it("carries no tones where neither names one", async () => {
    expect(await probe((contract) => "tones" in contract.column({ name: "status", kind: "enum", options: ["A"] }))).toBe(false);
  });
});
