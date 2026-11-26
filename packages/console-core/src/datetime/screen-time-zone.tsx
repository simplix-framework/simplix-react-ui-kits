import { createContext, useContext, type ReactNode } from "react";
import { useAppTimeZone } from "@simplix-react/headless";
import { DisplayZoneProvider, useDefaultDisplayZone } from "@simplix-react/ui";

/** Props for {@link ScreenTimeZone}. */
export interface ScreenTimeZoneProps {
  /** The IANA zone of the screens under it; `undefined` hands them back to the installation's zone. */
  readonly zone: string | undefined;
  readonly children: ReactNode;
}

/**
 * Names the zone the screens under it reckon time in, where that is not the installation's: the
 * records of a workplace that sits in another zone than the server. Every instant those screens
 * draw, every date and time they take, and every day a period filter bounds is in this zone. A
 * nested one with no zone returns its screens to the installation's zone.
 *
 * <p>It is the framework's ambient display zone, so the framework's own date renderers under it
 * agree with the kit's.
 */
export function ScreenTimeZone({ zone, children }: ScreenTimeZoneProps) {
  return <DisplayZoneProvider zone={zone}>{children}</DisplayZoneProvider>;
}

/**
 * The zone this screen reckons time in: the one {@link ScreenTimeZone} names over it, else the
 * installation's. A kit part that draws an instant, takes one, or bounds a day reads the zone
 * here, never the installation's directly, so one screen cannot draw a time in two zones.
 */
export function useScreenTimeZone(): string {
  const named = useDefaultDisplayZone();
  const installation = useAppTimeZone();
  return named ?? installation;
}

/** Answers the zone the records of an entity reckon time in, or nothing where the screen's zone stands. */
export type RecordZoneOf = (entity: string) => string | undefined;

const RecordZoneContext = createContext<RecordZoneOf | undefined>(undefined);

/** Props for {@link RecordTimeZones}. */
export interface RecordTimeZonesProps {
  /** The zone of each entity's records, by the name the contract gives the entity (`visit`). */
  readonly zoneOf: RecordZoneOf;
  readonly children: ReactNode;
}

/**
 * Names the zone the records of each entity reckon time in, wherever they are drawn: on their own
 * screen, in a tab of another record, in a preview opened from any screen. An application whose
 * workplace sits in another zone than its server mounts it once, so a visit reads the same hour in
 * the visit list and in the tab of the visit type that lists it.
 *
 * <p>{@link ScreenTimeZone} names the zone of what a screen draws beside its records (the stamps
 * under a record, the bounds of a period strip); this names the zone of the records themselves, and
 * wins over it for them.
 */
export function RecordTimeZones({ zoneOf, children }: RecordTimeZonesProps) {
  return <RecordZoneContext.Provider value={zoneOf}>{children}</RecordZoneContext.Provider>;
}

/**
 * The zone the records of an entity reckon time in: the one {@link RecordTimeZones} answers for
 * the entity, else the screen's ({@link useScreenTimeZone}). The record contract reads its zone
 * here, so an instant of a record is drawn, entered and filtered in one zone on every screen.
 *
 * @param entity the entity as the contract names it
 */
export function useRecordTimeZone(entity: string): string {
  const zoneOf = useContext(RecordZoneContext);
  const screen = useScreenTimeZone();
  return zoneOf?.(entity) ?? screen;
}
