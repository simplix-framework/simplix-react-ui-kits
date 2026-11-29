import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getAppTimeZone } from "@simplix-react/headless";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { useRecordContract, type ContractField } from "../../entity/record-contract";
import { RecordTimeZones, ScreenTimeZone, useScreenTimeZone } from "../screen-time-zone";

type Contract = ReturnType<typeof useRecordContract>;

/** Renders `read` under the given layers of screen zones, outermost first, and returns what it wrote. */
function probe<T>(zones: readonly (string | undefined)[] | null, read: (zone: string, contract: Contract) => T): T {
  function Probe() {
    const zone = useScreenTimeZone();
    const contract = useRecordContract("visit");
    return createElement("pre", null, JSON.stringify(read(zone, contract)));
  }
  const inner = (zones ?? []).reduceRight<ReactElement>((children, zone) => createElement(ScreenTimeZone, { zone, children }), createElement(Probe));
  const html = renderToStaticMarkup(createElement(UIProvider, { children: inner }));
  const json = /<pre>([\s\S]*)<\/pre>/.exec(html)?.[1] ?? "null";
  return JSON.parse(json.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'")) as T;
}

const startsAt: ContractField = { name: "startsAt", kind: "instant" };
// Half past midnight on the second of March in Seoul, and still the first of March in New York.
const row = { startsAt: "2026-03-01T15:30:00Z" };
// A zone that is never the installation's default, so the two are told apart whatever the build's zone.
const ELSEWHERE = getAppTimeZone() === "America/New_York" ? "Asia/Seoul" : "America/New_York";

describe("useScreenTimeZone", () => {
  it("is the installation's zone on a screen no zone was named over", () => {
    expect(probe(null, (zone) => zone)).toBe(getAppTimeZone());
  });

  it("is the zone named over the screen", () => {
    expect(probe([ELSEWHERE], (zone) => zone)).toBe(ELSEWHERE);
  });

  it("returns to the installation's zone under a nested layer that names none", () => {
    expect(probe([ELSEWHERE, undefined], (zone) => zone)).toBe(getAppTimeZone());
  });
});

describe("a record contract under a screen zone", () => {
  it("draws an instant in the screen's zone, not the installation's", () => {
    const here = probe(null, (_zone, contract) => contract.value(startsAt, row));
    const there = probe([ELSEWHERE], (_zone, contract) => contract.value(startsAt, row));
    expect(there).not.toEqual(here);
    expect(probe([getAppTimeZone()], (_zone, contract) => contract.value(startsAt, row))).toEqual(here);
  });

  it("takes an instant in the screen's zone", () => {
    expect(probe([ELSEWHERE], (_zone, contract) => contract.formField(startsAt, row))).toMatchObject({ kind: "datetime", zone: ELSEWHERE });
    expect(probe(null, (_zone, contract) => contract.formField(startsAt, row))).toMatchObject({ kind: "datetime", zone: getAppTimeZone() });
  });
});

describe("a record contract under the zones of its records", () => {
  /** The instant of a `visit` drawn under a screen zone and an answer for each entity. */
  function drawn(screen: string | undefined, zoneOf: (entity: string) => string | undefined) {
    function Probe() {
      const contract = useRecordContract("visit");
      return createElement("pre", null, JSON.stringify({ value: contract.value(startsAt, row), field: contract.formField(startsAt, row) }));
    }
    const html = renderToStaticMarkup(
      createElement(UIProvider, { children: createElement(RecordTimeZones, { zoneOf, children: createElement(ScreenTimeZone, { zone: screen, children: createElement(Probe) }) }) }),
    );
    const json = /<pre>([\s\S]*)<\/pre>/.exec(html)?.[1] ?? "null";
    return JSON.parse(json.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'")) as { value: unknown; field: { zone?: string } };
  }

  it("draws and takes a record's instant in the zone of its entity, whatever screen it stands on", () => {
    const onItsOwnScreen = drawn(ELSEWHERE, (entity) => (entity === "visit" ? ELSEWHERE : undefined));
    const inAnotherRecordsTab = drawn(undefined, (entity) => (entity === "visit" ? ELSEWHERE : undefined));
    expect(inAnotherRecordsTab.value).toEqual(onItsOwnScreen.value);
    expect(inAnotherRecordsTab.field.zone).toBe(ELSEWHERE);
  });

  it("leaves an entity nothing is answered for in the screen's zone", () => {
    const answered = drawn(ELSEWHERE, () => undefined);
    expect(answered.field.zone).toBe(ELSEWHERE);
    expect(drawn(undefined, () => undefined).field.zone).toBe(getAppTimeZone());
  });

  it("keeps the installation's zone for an entity answered with it, on a screen of another zone", () => {
    expect(drawn(ELSEWHERE, () => getAppTimeZone()).field.zone).toBe(getAppTimeZone());
  });
});
