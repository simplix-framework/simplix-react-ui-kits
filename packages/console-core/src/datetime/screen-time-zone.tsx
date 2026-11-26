import type { ReactNode } from "react";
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
